export const COAT_COLORS = [
  {name:'블루',value:'#344d81'},
  {name:'버건디',value:'#7c3545'},
  {name:'그린',value:'#42624e'},
  {name:'옐로',value:'#c4a25e'},
  {name:'그레이',value:'#78838c'},
  {name:'핑크',value:'#c8899d'},
  {name:'오렌지',value:'#bd7958'},
  {name:'퍼플',value:'#8876a4'},
];

export const DEFAULT_COAT = COAT_COLORS[0].value;

export function validCoatColor(value: unknown): value is string {
  return COAT_COLORS.some(color => color.value === value);
}
