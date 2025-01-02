function toMSDate(JSDate: Date) {
  const returnDateTime =
    25569.0 + // Offset date to match MS format https://stackoverflow.com/a/61106439/11166939
    (JSDate.getTime() - JSDate.getTimezoneOffset() * 60 * 1000) /
      (1000 * 60 * 60 * 24);
  return returnDateTime;
}

export default toMSDate;
