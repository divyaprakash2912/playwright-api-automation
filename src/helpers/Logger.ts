import winston from 'winston';

class Logger {
  private static instance: Logger;
  private logger: winston.Logger;

  private constructor() {
    const transports: winston.transport[] = [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
          winston.format.printf(({ timestamp, level, message, ...meta }) => {
            const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
            return `[${timestamp}] ${level}: ${message}${metaStr}`;
          })
        ),
      }),
    ];

    if (process.env.LOG_FILE) {
      transports.push(
        new winston.transports.File({
          filename: process.env.LOG_FILE,
          format: winston.format.combine(
            winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
            winston.format.json()
          ),
        })
      );
    }

    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      transports,
    });
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  info(msg: string, meta?: Record<string, unknown>): void {
    this.logger.info(msg, meta);
  }

  warn(msg: string, meta?: Record<string, unknown>): void {
    this.logger.warn(msg, meta);
  }

  error(msg: string, meta?: Record<string, unknown>): void {
    this.logger.error(msg, meta);
  }

  debug(msg: string, meta?: Record<string, unknown>): void {
    this.logger.debug(msg, meta);
  }

  logRequest(method: string, url: string, headers: Record<string, string>, body?: unknown): void {
    this.logger.info(`--> ${method.toUpperCase()} ${url}`, {
      headers,
      ...(body !== undefined ? { body } : {}),
    });
  }

  logResponse(status: number, url: string, duration: number, body?: unknown): void {
    const level = status >= 400 ? 'warn' : 'info';
    this.logger[level](`<-- ${status} ${url} (${duration}ms)`, {
      ...(body !== undefined ? { body } : {}),
    });
  }
}

export default Logger.getInstance();
