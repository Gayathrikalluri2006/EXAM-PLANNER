// Harmonized Burgundy, Gold, Terracotta, Bronze & Warm Heritage Palette
export const SLOT_COLORS = [
  '#7A1C33', // Royal Burgundy
  '#B8862D', // Burnished Gold
  '#9E3B33', // Terracotta Crimson
  '#5C2A4D', // Deep Plum Wine
  '#8C5A2B', // Antique Bronze
  '#A64B58', // Dusty Rose Burgundy
  '#6E4726', // Espresso Umber
  '#C47D2C', // Warm Amber Ochre
  '#4A1828', // Dark Oxblood
  '#9B6B43', // Saddle Sand
  '#7D354A', // Mulberry
  '#B0713C', // Copper Gold
];

export const DEPT_COLORS: Record<string, string> = {
  'Computer Science': '#7A1C33',
  'Electronics': '#B8862D',
  'Mechanical': '#9E3B33',
  'Mathematics': '#5C2A4D',
  'Management': '#8C5A2B',
};

export function getSlotColor(slotIndex: number): string {
  return SLOT_COLORS[slotIndex % SLOT_COLORS.length];
}

export function getDeptColor(dept: string): string {
  return DEPT_COLORS[dept] || '#7A1C33';
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function toCsv(headers: string[], rows: Array<Array<string | number | boolean>>): string {
  const escape = (val: string | number | boolean) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
}
