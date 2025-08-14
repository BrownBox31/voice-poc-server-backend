import * as winston from 'winston';
// import DailyRotateFile from 'winston-daily-rotate-file';
import 'winston-daily-rotate-file';

const winstonConfig = {
  level: 'info',
  format: winston.format.combine(
    winston.format.label({
      // label: path.basename(process.cwd()),
      label: 'voice_inspection_backend',
    }),
    winston.format.timestamp(),
    winston.format.json(),
  ),
  transports: [
    new winston.transports.DailyRotateFile({
      dirname: process.env.LOGS_DIR || 'logs',
      filename: 'error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      zippedArchive: true,
      maxSize: '5m',
      maxFiles: '5d',
    }),
    new winston.transports.DailyRotateFile({
      dirname: process.env.LOGS_DIR || 'logs',
      filename: 'combined-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'info',
      zippedArchive: true,
      maxSize: '5m',
      maxFiles: '5d',
    }),
  ],
};

export default winstonConfig;
