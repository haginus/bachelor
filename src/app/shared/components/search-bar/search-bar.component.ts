import { Component, ElementRef, input, model, output, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { map, of, Subject, switchMap, timer } from 'rxjs';

@Component({
  selector: 'app-search-bar',
  imports: [
    MatInput,
    MatIcon,
  ],
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: SearchBarComponent,
      multi: true,
    },
  ],
  host: {
    '(click)': 'inputElement.nativeElement.focus()',
    '[class.focused]': 'inputFocused()',
  }
})
export class SearchBarComponent implements ControlValueAccessor {

  @ViewChild('input', { static: true }) protected inputElement!: ElementRef<HTMLInputElement>;

  private readonly inputChanges = new Subject<string>();

  private _onChange: (value: any) => any = () => {};

  readonly placeholder = input<string>($localize `Căutați...`);
  readonly value = model('');

  readonly search = output<string>();
  readonly inputFocused = signal<boolean>(false);

  constructor() {
    this.inputChanges.pipe(
      map(value => value.trim()),
      switchMap(value => value === '' ? of(value) : timer(400).pipe(map(() => value))),
      takeUntilDestroyed(),
    ).subscribe(value => {
      this.search.emit(value);
      this._onChange(value);
    });
  }

  writeValue(value: any): void {
    this.value.set(value);
  }

  registerOnChange(fn: any): void {
    this._onChange = fn;
  }

  registerOnTouched(fn: any): void {

  }

  onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.value.set(value);
    this.inputChanges.next(value);
  }

  clear(): void {
    this.value.set('');
    this.inputChanges.next('');
  }
}
