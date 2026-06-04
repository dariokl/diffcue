import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import { defaultRules } from "./rules.js";
import type { DiffcueConfig, Rule } from "./types.js";

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

const configFileName = ".diffcue.yml";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const validateRule = (value: unknown, index: number): Rule => {
  const label = `rules[${index}]`;

  if (!isRecord(value)) {
    throw new ConfigError(`${label} must be an object.`);
  }

  if (typeof value.id !== "string" || value.id.trim().length === 0) {
    throw new ConfigError(`${label}.id must be a non-empty string.`);
  }

  if (typeof value.title !== "string" || value.title.trim().length === 0) {
    throw new ConfigError(`${label}.title must be a non-empty string.`);
  }

  if (!isStringArray(value.paths)) {
    throw new ConfigError(`${label}.paths must be an array of strings.`);
  }

  if (!isStringArray(value.terms)) {
    throw new ConfigError(`${label}.terms must be an array of strings.`);
  }

  if (!isStringArray(value.checklist)) {
    throw new ConfigError(`${label}.checklist must be an array of strings.`);
  }

  return {
    id: value.id,
    title: value.title,
    paths: value.paths,
    terms: value.terms,
    checklist: value.checklist
  };
};

const validateConfig = (value: unknown): DiffcueConfig => {
  if (!isRecord(value)) {
    throw new ConfigError(`${configFileName} must contain a YAML object.`);
  }

  if (!Array.isArray(value.rules)) {
    throw new ConfigError("rules must be an array.");
  }

  return {
    rules: value.rules.map(validateRule)
  };
};

const formatYamlParseError = (error: unknown): string => {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return "invalid YAML";
};

export const loadConfig = async (cwd = process.cwd()): Promise<DiffcueConfig> => {
  const configPath = join(cwd, configFileName);

  let source: string;

  try {
    source = await readFile(configPath, "utf8");
  } catch (error: unknown) {
    if (isRecord(error) && error.code === "ENOENT") {
      return { rules: defaultRules };
    }

    throw new ConfigError(`Could not read ${configFileName}.`);
  }

  try {
    return validateConfig(parse(source));
  } catch (error: unknown) {
    if (error instanceof ConfigError) {
      throw error;
    }

    throw new ConfigError(`Could not parse ${configFileName}: ${formatYamlParseError(error)}`);
  }
};
