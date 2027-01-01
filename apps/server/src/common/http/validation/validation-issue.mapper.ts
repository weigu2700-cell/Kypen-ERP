import type { StandardSchemaValidationPipeOptions } from '@nestjs/common';
import type { ValidationIssue } from '../contracts/problem-details.js';
import { toJsonPointer } from './to-json-pointer.js';

type ExceptionFactory = NonNullable<
  StandardSchemaValidationPipeOptions['exceptionFactory']
>;
type SchemaIssues = Parameters<ExceptionFactory>[0];

type SchemaIssue = SchemaIssues[number];

type ValidationIssueMapping = Omit<ValidationIssue, 'pointer'>;

const getIssueCode = (issue: SchemaIssue): string | undefined => {
  return 'code' in issue && typeof issue.code === 'string'
    ? issue.code
    : undefined;
};

const getIssueKeys = (issue: SchemaIssue): string[] => {
  if (!('keys' in issue) || !Array.isArray(issue.keys)) {
    return [];
  }

  return issue.keys.filter((key): key is string => typeof key === 'string');
};

const FALLBACK_MAPPING: ValidationIssueMapping = {
  code: 'INVALID_VALUE',
  message: '字段值不合法',
};

// 只返回项目定义的提示，避免原始校验消息携带用户输入。
const ISSUE_MAPPING = new Map<string, ValidationIssueMapping>([
  ['invalid_type', { code: 'INVALID_TYPE', message: '字段类型不正确' }],
  ['too_small', { code: 'TOO_SMALL', message: '字段值低于允许范围' }],
  ['too_big', { code: 'TOO_BIG', message: '字段值超出允许范围' }],
  ['invalid_format', { code: 'INVALID_FORMAT', message: '字段格式不正确' }],
  ['invalid_value', FALLBACK_MAPPING],
  [
    'not_multiple_of',
    { code: 'INVALID_MULTIPLE', message: '字段值不符合倍数要求' },
  ],
  ['invalid_union', { code: 'INVALID_VALUE', message: '字段值不符合要求' }],
  ['custom', { code: 'INVALID_VALUE', message: '字段值不符合要求' }],
  ['unrecognized_keys', { code: 'UNKNOWN_FIELD', message: '包含不允许的字段' }],
]);

function mapValidationIssue(issue: SchemaIssue): ValidationIssue[] {
  const code = getIssueCode(issue);
  const mapping = ISSUE_MAPPING.get(code ?? '') ?? FALLBACK_MAPPING;

  if (code !== 'unrecognized_keys') {
    return [{ pointer: toJsonPointer(issue.path), ...mapping }];
  }

  const keys = getIssueKeys(issue);
  if (keys.length === 0) {
    return [{ pointer: toJsonPointer(issue.path), ...mapping }];
  }

  return keys.map((key) => ({
    pointer: toJsonPointer([...(issue.path ?? []), key]),
    ...mapping,
  }));
}

export function mapValidationIssues(issues: SchemaIssues): ValidationIssue[] {
  return issues.flatMap(mapValidationIssue);
}
