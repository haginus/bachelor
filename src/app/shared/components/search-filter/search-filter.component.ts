import { Component, computed, effect, ElementRef, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { Observable } from 'rxjs';

/** A button that opens a menu where one option is picked, or a text or number is written */
@Component({
  selector: 'app-search-filter',
  imports: [
    MatMenuModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    FormsModule,
  ],
  templateUrl: './search-filter.component.html',
  styleUrl: './search-filter.component.scss',
  host: {
    '[class.has-value]': 'hasValue()',
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: SearchFilterComponent,
      multi: true,
    },
  ]
})
export class SearchFilterComponent<T = any> implements ControlValueAccessor {
  readonly name = input.required<string>();
  readonly icon = input.required<string>();
  readonly type = input<SearchFilterType>('select');
  readonly optionsInput = input<Option<T>[] | Observable<Option<T>[]>>([], { alias: 'options' });

  protected readonly options = signal<Option<T>[]>([]);
  protected readonly value = signal<T | string | number | null>(null);
  /** What is written in the menu, until it is applied */
  protected readonly text = signal<string | number | null>('');
  protected readonly disabled = signal(false);
  protected readonly hasValue = computed(() => this.value() !== null && this.value() !== undefined && this.value() !== '');
  protected readonly label = computed(() => {
    if(!this.hasValue()) return this.name();
    if(this.type() !== 'select') return `${this.name()}: ${this.value()}`;
    return this.options().find(option => option.value === this.value())?.label ?? this.name();
  });

  private readonly menuTrigger = viewChild(MatMenuTrigger);
  private readonly textInput = viewChild<ElementRef<HTMLInputElement>>('textInput');
  private onChange: (value: any) => void = () => {};

  constructor() {
    effect(onCleanup => {
      const options = this.optionsInput();
      if(options instanceof Observable) {
        const subscription = options.subscribe(options => this.options.set(options));
        onCleanup(() => subscription.unsubscribe());
      } else {
        this.options.set(options);
      }
    });
  }

  protected setValue(value: T | string | number | null) {
    this.value.set(value);
    this.onChange(value);
    this.menuTrigger()?.closeMenu();
  }

  protected setText(text: string | number | null) {
    const value = String(text ?? '').trim();
    this.setValue(value === '' ? null : this.type() === 'number' ? Number(value) : value);
  }

  protected onMenuOpened() {
    this.text.set(this.hasValue() ? this.value() as string | number : '');
    setTimeout(() => this.textInput()?.nativeElement.select());
  }

  /** The menu would otherwise use the keys written in the field to move between its items. */
  protected onMenuKeydown(event: KeyboardEvent) {
    if(this.type() !== 'select' && event.key !== 'Escape') {
      event.stopPropagation();
    }
  }

  writeValue(value: any): void {
    this.value.set(value ?? null);
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(): void {}

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

}

export type SearchFilterType = 'select' | 'text' | 'number';

interface Option<T> {
  label: string;
  value: T;
}
