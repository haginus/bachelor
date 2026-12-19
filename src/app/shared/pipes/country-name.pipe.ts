import { inject, LOCALE_ID, Pipe, PipeTransform } from '@angular/core';
import { countries } from '../../lib/countries';

/** Names a country, given its ISO 3166-1 alpha-2 code */
@Pipe({ name: 'countryName' })
export class CountryNamePipe implements PipeTransform {
  private readonly locale = inject(LOCALE_ID);
  private readonly names = new Intl.DisplayNames([this.locale], { type: 'region' });

  transform(code: string | null | undefined): string {
    if(!code) return '';
    if(this.locale !== 'en-GB' && countries[code]) return countries[code];
    try {
      return this.names.of(code) ?? code;
    } catch {
      return code;
    }
  }
}
