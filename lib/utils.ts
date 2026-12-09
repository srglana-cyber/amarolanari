import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateBR(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Data não informada';
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

export function getPeriodoDoDia(horario: string | null | undefined): string {
  if (!horario) return 'Não informado';
  const hour = Number.parseInt(horario.split(':')[0], 10);
  if (Number.isNaN(hour)) return 'Não informado';
  if (hour >= 0 && hour < 6) return 'Madrugada (00h–05h59)';
  if (hour >= 6 && hour < 12) return 'Manhã (06h–11h59)';
  if (hour >= 12 && hour < 18) return 'Tarde (12h–17h59)';
  return 'Noite (18h–23h59)';
}
