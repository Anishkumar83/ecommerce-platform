import { Pipe, PipeTransform } from '@angular/core';

/** PLATFORM_ADMIN -> "Platform admin". For showing backend codes to people. */
@Pipe({ name: 'label', standalone: true })
export class LabelPipe implements PipeTransform {
  transform(code: string | null | undefined): string {
    if (!code) return '';
    const text = code.replace(/[_-]+/g, ' ').trim().toLowerCase();
    const sentence = text.charAt(0).toUpperCase() + text.slice(1);
    return sentence.replace(/\b(kyc|id|api|url|iam)\b/gi, (word) => word.toUpperCase());
  }
}
