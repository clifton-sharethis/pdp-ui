export const EMAIL_PATTERN = /(\S+@\S+)/;
export const URL_PATTERN = /(https?:\/\/[^ ]+)/;

export function identifyTextType(text: string) {
  if (EMAIL_PATTERN.test(text)) {
    return "EMAIL";
  }
  if (URL_PATTERN.test(text)) {
    return "URL";
  }
  return "TEXT";
}
