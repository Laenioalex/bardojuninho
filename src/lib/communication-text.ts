const variables = ["nome","data","local","adversario","vencimento","valor","periodo"] as const;
export const templateVariables = variables.join(", ");

export function renderMessage(template:string, values:Record<string,string>) {
  const tokens = [...template.matchAll(/\{([^{}]+)\}/g)];
  if (tokens.some((token)=>!variables.includes(token[1] as typeof variables[number]) ||
      !values[token[1]]?.trim() || values[token[1]].length > 200)) return null;
  const body = template.replace(/\{([^{}]+)\}/g,(_match,key:string)=>values[key].trim());
  if (!body.trim() || body.length > 2000 || /[{}]/.test(body)) return null;
  return body;
}

export function whatsappLink(phone:string, body:string) {
  if (!/^[1-9]\d{7,14}$/.test(phone) || !body.trim() || body.length > 2000) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(body)}`;
}
