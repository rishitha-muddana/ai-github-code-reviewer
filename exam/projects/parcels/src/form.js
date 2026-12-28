// The fields on the public quote form, as people fill them in
export const FIELDS = {
  weight: { label: 'Weight', unit: 'kg', step: 0.1 },
  length: { label: 'Length', unit: 'cm', step: 1 },
  width: { label: 'Width', unit: 'cm', step: 1 },
  height: { label: 'Height', unit: 'cm', step: 1 },
};

export function readForm(values) {
  const form = {};
  for (const [name, field] of Object.entries(FIELDS)) {
    const number = Number(values[name]);
    if (!(number > 0)) throw new Error(`${field.label} must be more than 0 ${field.unit}`);
    form[name] = number;
  }
  return form;
}
