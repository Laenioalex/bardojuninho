"use client";

export function PrintStatement() {
  return <button className="action print-control" type="button" onClick={()=>window.print()}>Imprimir ou salvar em PDF</button>;
}
