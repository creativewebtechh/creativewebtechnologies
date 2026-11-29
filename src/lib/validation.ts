import type { ApiFieldErrors } from './api';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(values: Record<string, string>, field: string): string {
  return (values[field] ?? '').trim();
}

function requireText(
  errors: ApiFieldErrors,
  values: Record<string, string>,
  field: string,
  message: string
): string {
  const value = text(values, field);
  if (value === '') {
    errors[field] = message;
  }
  return value;
}

function validateEmail(errors: ApiFieldErrors, value: string, field = 'email'): void {
  if (value !== '' && !emailPattern.test(value)) {
    errors[field] = 'Enter a valid email address.';
  }
}

export function validateContact(values: Record<string, string>): ApiFieldErrors {
  const errors: ApiFieldErrors = {};
  const name = requireText(errors, values, 'name', 'Enter your name.');
  const email = requireText(errors, values, 'email', 'Enter your email address.');
  const phone = text(values, 'phone');
  requireText(errors, values, 'project_type', 'Select a project type.');
  const message = requireText(errors, values, 'message', 'Describe your project.');

  if (name.length > 0 && name.length < 2) {
    errors.name = 'Name is too short.';
  }
  validateEmail(errors, email);
  if (phone !== '' && phone.replace(/\D/g, '').length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (message.length > 0 && message.length < 10) {
    errors.message = 'Please use at least 10 characters.';
  }
  return errors;
}

export function validateQuote(values: Record<string, string>): ApiFieldErrors {
  const errors: ApiFieldErrors = {};
  const name = requireText(errors, values, 'name', 'Enter your name.');
  const email = requireText(errors, values, 'email', 'Enter your email address.');
  const phone = text(values, 'phone');
  requireText(errors, values, 'project_type', 'Select a project type.');
  const description = requireText(errors, values, 'description', 'Describe your project.');
  requireText(errors, values, 'budget', 'Select a budget range.');
  requireText(errors, values, 'timeline', 'Select a timeline.');

  if (name.length > 0 && name.length < 2) {
    errors.name = 'Name is too short.';
  }
  validateEmail(errors, email);
  if (phone !== '' && phone.replace(/\D/g, '').length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (description.length > 0 && description.length < 10) {
    errors.description = 'Please use at least 10 characters.';
  }
  return errors;
}

export function validateQuoteStep(step: number, values: Record<string, string>): ApiFieldErrors {
  const all = validateQuote(values);
  const fieldsByStep: Record<number, string[]> = {
    1: ['project_type'],
    2: ['description'],
    3: ['budget', 'timeline'],
    4: ['name', 'email', 'phone'],
    5: [],
  };
  const fields = fieldsByStep[step] ?? [];
  const result: ApiFieldErrors = {};
  for (const field of fields) {
    if (all[field]) {
      result[field] = all[field];
    }
  }
  return result;
}

export function validateRegistration(values: Record<string, string>): ApiFieldErrors {
  const errors: ApiFieldErrors = {};
  const name = requireText(errors, values, 'name', 'Enter your name.');
  const email = requireText(errors, values, 'email', 'Enter your email address.');
  const phone = requireText(errors, values, 'phone', 'Enter your phone number.');
  const password = requireText(errors, values, 'password', 'Create a password.');
  const confirmation = requireText(
    errors,
    values,
    'password_confirmation',
    'Confirm your password.'
  );

  if (name.length > 0 && name.length < 2) {
    errors.name = 'Name is too short.';
  }
  validateEmail(errors, email);
  if (phone !== '' && phone.replace(/\D/g, '').length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (password.length > 0 && password.length < 8) {
    errors.password = 'Use at least 8 characters.';
  }
  if (confirmation !== '' && confirmation !== password) {
    errors.password_confirmation = 'Passwords do not match.';
  }
  return errors;
}

export function validateLogin(values: Record<string, string>): ApiFieldErrors {
  const errors: ApiFieldErrors = {};
  const email = requireText(errors, values, 'email', 'Enter your email address.');
  requireText(errors, values, 'password', 'Enter your password.');
  validateEmail(errors, email);
  return errors;
}
