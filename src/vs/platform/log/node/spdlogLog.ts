/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import type * as spdlog from '@vscode/spdlog';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { ByteSize } from '../../files/common/files.js';
import { AbstractMessageLogger, ILogger, LogLevel } from '../common/log.js';

enum SpdLogLevel {
	Trace,
	Debug,
	Info,
	Warning,
	Error,
	Critical,
	Off
}

function toSpdLogLevel(level: LogLevel): SpdLogLevel {
	switch (level) {
		case LogLevel.Trace: return SpdLogLevel.Trace;
		case LogLevel.Debug: return SpdLogLevel.Debug;
		case LogLevel.Info: return SpdLogLevel.Info;
		case LogLevel.Warning: return SpdLogLevel.Warning;
		case LogLevel.Error: return SpdLogLevel.Error;
		case LogLevel.Off: return SpdLogLevel.Off;
		default: return SpdLogLevel.Info;
	}
}

// ScCode: `@vscode/spdlog` is a native module not shipped with the extension
// host bundle. Fall back to a small synchronous file logger so extension logs
// still land on disk without a noisy ERR_MODULE_NOT_FOUND on every startup.
function createFallbackLogger(_name: string, logfilePath: string, donotUseFormatters: boolean): spdlog.Logger {
	let level = SpdLogLevel.Trace;
	let pattern = '%Y-%m-%d %H:%M:%S.%e [%l] %v';
	let dropped = false;
	try {
		fs.mkdirSync(path.dirname(logfilePath), { recursive: true });
	} catch {
		// Directory creation failures surface on write below.
	}
	const label = (value: SpdLogLevel): string => {
		switch (value) {
			case SpdLogLevel.Trace: return 'trace';
			case SpdLogLevel.Debug: return 'debug';
			case SpdLogLevel.Info: return 'info';
			case SpdLogLevel.Warning: return 'warn';
			case SpdLogLevel.Error: return 'error';
			case SpdLogLevel.Critical: return 'critical';
			default: return 'off';
		}
	};
	const format = (value: SpdLogLevel, message: string): string => {
		if (donotUseFormatters) {
			return message;
		}
		const now = new Date();
		const pad = (n: number, width = 2) => String(n).padStart(width, '0');
		return pattern
			.replace('%Y', String(now.getFullYear()))
			.replace('%m', pad(now.getMonth() + 1))
			.replace('%d', pad(now.getDate()))
			.replace('%H', pad(now.getHours()))
			.replace('%M', pad(now.getMinutes()))
			.replace('%S', pad(now.getSeconds()))
			.replace('%e', pad(now.getMilliseconds(), 3))
			.replace('%l', label(value))
			.replace('%v', message);
	};
	const write = (value: SpdLogLevel, message: string): void => {
		if (dropped || level === SpdLogLevel.Off || value < level) {
			return;
		}
		try {
			fs.appendFileSync(logfilePath, `${format(value, message)}\n`, 'utf8');
		} catch {
			// Logging must never crash the extension host.
		}
	};
	return {
		trace: (message: string) => write(SpdLogLevel.Trace, message),
		debug: (message: string) => write(SpdLogLevel.Debug, message),
		info: (message: string) => write(SpdLogLevel.Info, message),
		warn: (message: string) => write(SpdLogLevel.Warning, message),
		error: (message: string) => write(SpdLogLevel.Error, message),
		critical: (message: string) => write(SpdLogLevel.Critical, message),
		setLevel: (value: number) => { level = value as SpdLogLevel; },
		setPattern: (value: string) => { pattern = value; },
		clearFormatters: () => { /* fallback uses the simple formatter */ },
		flush: () => { /* writes are synchronous */ },
		drop: () => { dropped = true; },
	} as unknown as spdlog.Logger;
}

async function createSpdLogLogger(name: string, logfilePath: string, filesize: number, filecount: number, donotUseFormatters: boolean): Promise<spdlog.Logger | null> {
	try {
		const _spdlog = await import('@vscode/spdlog');
		_spdlog.setFlushOn(SpdLogLevel.Trace);
		const logger = await _spdlog.createAsyncRotatingLogger(name, logfilePath, filesize, filecount);
		if (donotUseFormatters) {
			logger.clearFormatters();
		} else {
			logger.setPattern('%Y-%m-%d %H:%M:%S.%e [%l] %v');
		}
		return logger;
	} catch {
		return createFallbackLogger(name, logfilePath, donotUseFormatters);
	}
}

interface ILog {
	level: LogLevel;
	message: string;
}

function log(logger: spdlog.Logger, level: LogLevel, message: string): void {
	switch (level) {
		case LogLevel.Trace: logger.trace(message); break;
		case LogLevel.Debug: logger.debug(message); break;
		case LogLevel.Info: logger.info(message); break;
		case LogLevel.Warning: logger.warn(message); break;
		case LogLevel.Error: logger.error(message); break;
		case LogLevel.Off: /* do nothing */ break;
		default: throw new Error(`Invalid log level ${level}`);
	}
}

function setLogLevel(logger: spdlog.Logger, level: LogLevel): void {
	switch (level) {
		case LogLevel.Trace: logger.setLevel(SpdLogLevel.Trace); break;
		case LogLevel.Debug: logger.setLevel(SpdLogLevel.Debug); break;
		case LogLevel.Info: logger.setLevel(SpdLogLevel.Info); break;
		case LogLevel.Warning: logger.setLevel(SpdLogLevel.Warning); break;
		case LogLevel.Error: logger.setLevel(SpdLogLevel.Error); break;
		case LogLevel.Off: logger.setLevel(SpdLogLevel.Off); break;
		default: throw new Error(`Invalid log level ${level}`);
	}
}

export class SpdLogLogger extends AbstractMessageLogger implements ILogger {

	private buffer: ILog[] = [];
	private readonly _loggerCreationPromise: Promise<void>;
	private _logger: spdlog.Logger | undefined;

	constructor(
		name: string,
		filepath: string,
		rotating: boolean,
		donotUseFormatters: boolean,
		level: LogLevel,
	) {
		super();
		this.setLevel(level);
		this._loggerCreationPromise = this._createSpdLogLogger(name, filepath, rotating, donotUseFormatters);
		this._register(this.onDidChangeLogLevel(level => {
			if (this._logger) {
				setLogLevel(this._logger, level);
			}
		}));
	}

	private async _createSpdLogLogger(name: string, filepath: string, rotating: boolean, donotUseFormatters: boolean): Promise<void> {
		const filecount = rotating ? 6 : 1;
		const filesize = (30 / filecount) * ByteSize.MB;
		const logger = await createSpdLogLogger(name, filepath, filesize, filecount, donotUseFormatters);
		if (logger) {
			this._logger = logger;
			setLogLevel(this._logger, this.getLevel());
			for (const { level, message } of this.buffer) {
				log(this._logger, level, message);
			}
			this.buffer = [];
		}
	}

	protected log(level: LogLevel, message: string): void {
		if (this._logger) {
			log(this._logger, level, message);
		} else if (this.getLevel() <= level) {
			this.buffer.push({ level, message });
		}
	}

	override flush(): void {
		if (this._logger) {
			this.flushLogger();
		} else {
			this._loggerCreationPromise.then(() => this.flushLogger());
		}
	}

	override dispose(): void {
		if (this._logger) {
			this.disposeLogger();
		} else {
			this._loggerCreationPromise.then(() => this.disposeLogger());
		}
		super.dispose();
	}

	private flushLogger(): void {
		if (this._logger) {
			this._logger.flush();
		}
	}

	private disposeLogger(): void {
		if (this._logger) {
			this._logger.drop();
			this._logger = undefined;
		}
	}
}
