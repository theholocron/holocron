import * as fs from "node:fs";
import * as path from "node:path";

import winston from "winston";

import { config } from "@/utils/config";

const LOGS: string = config.get("preferences.logs");

if (!fs.existsSync(LOGS)) {
	fs.mkdirSync(LOGS, { recursive: true });
}

export type LogLevel = "error" | "warn" | "info" | "verbose" | "debug";

export const logger = winston.createLogger({
	// "debug" so that log.data() lines reach the file; every call site decides what is worth logging.
	level: "debug",
	format: winston.format.combine(
		winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
		winston.format.printf(({ timestamp, level, message }) => `${String(timestamp)} ${level}: ${String(message)}`)
	),
	transports: [
		new winston.transports.File({ filename: path.join(LOGS, "cli-template.log") }),
		new winston.transports.File({ filename: path.join(LOGS, "error.log"), level: "error" }),
	],
});
