import { booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, signal, ViewChild, ViewEncapsulation } from '@angular/core';
import {
  CdkTable,
  CDK_TABLE,
  STICKY_POSITIONING_LISTENER,
  HeaderRowOutlet,
  DataRowOutlet,
  NoDataRowOutlet,
  FooterRowOutlet,
} from '@angular/cdk/table';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatToolbarModule } from '@angular/material/toolbar';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { Paginated } from '../../lib/types';
import { LoadingPageBarComponent } from '../components/loading-page-bar/loading-page-bar.component';
import { SearchBarComponent } from '../components/search-bar/search-bar.component';
import { SearchFilterComponent, SearchFilterType } from '../components/search-filter/search-filter.component';
import { AppCell, AppCellDef, AppColumnDef, AppHeaderCell, AppHeaderCellDef } from './cell';
import { AppSort } from './sort';

/** Same table as in FMI Identity, with text filters, filters that depend on others, and a synchronized URL */
@Component({
  selector: 'app-table',
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss',
  providers: [
    { provide: CdkTable, useExisting: AppTable },
    { provide: CDK_TABLE, useExisting: AppTable },
    { provide: STICKY_POSITIONING_LISTENER, useValue: null },
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [
    HeaderRowOutlet,
    DataRowOutlet,
    NoDataRowOutlet,
    FooterRowOutlet,
    MatPaginatorModule,
    MatToolbarModule,
    LoadingPageBarComponent,
    AppColumnDef,
    AppCell,
    AppCellDef,
    AppHeaderCell,
    AppHeaderCellDef,
    MatIconButton,
    MatIcon,
    SearchBarComponent,
    SearchFilterComponent,
    FormsModule,
  ],
  host: {
    '[class.full-height]': 'fullHeight()',
  }
})
// @ts-ignore
export class AppTable<T> extends CdkTable<T> {

  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly fullHeight = input(false, { transform: booleanAttribute });
  readonly usePagination = input(false, { transform: booleanAttribute });
  readonly hideToolbar = input(false, { transform: booleanAttribute });
  readonly useSearch = input(false, { transform: booleanAttribute });
  readonly searchPlaceholder = input<string>($localize`Căutați...`);
  readonly pageSizeOptions = input<number[]>([25, 50, 100]);
  readonly queryLoader = input<TableQueryLoader<T>>();
  readonly filters = input<TableFilter[]>([]);
  /** Filters that the user cannot change */
  readonly lockedFilters = input<FilterValues>({});
  /** Keeps the search, filters, sort and page in the URL */
  readonly syncUrl = input(false, { transform: booleanAttribute });

  readonly expandedElement = signal<T | null>(null);
  readonly isError = signal(false);

  @ViewChild('expandColumnDef', { static: true, read: AppColumnDef }) private readonly _expandColumnDef!: AppColumnDef;

  protected readonly isLoadingResults = signal(false);
  protected readonly count = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(0);
  /** What is written in the search bar. `search` is what was last searched for. */
  protected readonly searchText = signal('');
  private search = '';
  private readonly _filterValues = signal<FilterValues>({});
  readonly filterValues = computed<FilterValues>(() => ({ ...this._filterValues(), ...this.lockedFilters() }));
  protected readonly visibleFilters = computed(() => {
    const values = this.filterValues();
    return this.filters()
      .filter(filter => filter.visible?.(values) ?? true)
      .map(filter => ({ ...filter, options: typeof filter.options === 'function' ? filter.options(values) : filter.options }));
  });

  private sort: AppSort | null = null;
  private sortState: Pick<AppSort, 'active' | 'direction'> | null = null;
  private _viewInitialized = false;
  private loadSequence = 0;
  /** The parameters of the URL written by this table, to tell them apart from other navigations */
  private writtenParams: string | null = null;

  constructor() {
    super();
    this.elementRef.nativeElement.className = '';
    this.elementRef.nativeElement.role = null;
  }

  override ngOnInit() {
    super.ngOnInit();
    this.pageSize.set(this.pageSizeOptions()[0]);
    if(this.syncUrl()) {
      this.readParams(this.route.snapshot.queryParams);
    }
  }

  override _canRender() {
    return this._viewInitialized;
  }

  ngAfterViewInit() {
    this.addColumnDef(this._expandColumnDef);
    this._viewInitialized = true;
    if(!this.syncUrl()) {
      this.load();
      return;
    }
    // Also emits the current parameters, which start the first load
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      if(JSON.stringify(params) === this.writtenParams) return;
      this.writtenParams = JSON.stringify(params);
      this.readParams(params);
      this.load();
    });
  }

  public refresh(resetPage = false) {
    if(resetPage) this.pageIndex.set(0);
    return this.onQueryChange();
  }

  protected isLocked(property: string) {
    return this.lockedFilters()[property] !== undefined;
  }

  protected onSearch(search: string) {
    if(search === this.search) return;
    this.search = search;
    this.pageIndex.set(0);
    this.onQueryChange();
  }

  protected onFilterChange(property: string, value: any) {
    this.setFilterValues({ ...this._filterValues(), [property]: value }, property);
    this.pageIndex.set(0);
    this.onQueryChange();
  }

  protected onPageChange({ pageIndex, pageSize }: PageEvent) {
    this.pageIndex.set(pageIndex);
    this.pageSize.set(pageSize);
    this.onQueryChange();
  }

  registerAppSort(sort: AppSort) {
    this.sort = sort;
    this.applySort();
    this.sort.sortChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.pageIndex.set(0);
      this.onQueryChange();
    });
  }

  toggleElementExpansion(element: T) {
    this.expandedElement.update(expanded => expanded === element ? null : element);
  }

  /** Leaves out the filters without a value, the hidden ones and those that depend on the changed one. */
  private setFilterValues(values: FilterValues, changedProperty?: string) {
    const isBlank = (value: any) => value === null || value === undefined || value === '';
    const result: FilterValues = {};
    // Filters are listed after the ones they depend on
    const changed = new Set(changedProperty ? [changedProperty] : []);
    for(const { property, dependsOn, visible } of this.filters()) {
      if(dependsOn?.some(other => changed.has(other))) {
        changed.add(property);
        if(property !== changedProperty) continue;
      }
      if(!isBlank(values[property]) && (visible?.({ ...result, ...this.lockedFilters() }) ?? true)) {
        result[property] = values[property];
      }
    }
    this._filterValues.set(result);
  }

  private onQueryChange() {
    if(this.syncUrl()) this.writeParams();
    return this.load();
  }

  // URL

  private readParams(params: Params) {
    this.search = params['search'] ?? '';
    this.searchText.set(this.search);
    const pageSize = Number(params['pageSize']);
    this.pageSize.set(this.pageSizeOptions().includes(pageSize) ? pageSize : this.pageSizeOptions()[0]);
    const pageIndex = Number(params['page']);
    this.pageIndex.set(Number.isInteger(pageIndex) && pageIndex > 0 ? pageIndex : 0);
    this.sortState = { active: params['sortBy'] ?? '', direction: params['sortDirection'] === 'desc' ? 'desc' : params['sortBy'] ? 'asc' : '' };
    this.applySort();
    this.setFilterValues(Object.fromEntries(
      this.filters().map(filter => [filter.property, this.parseFilterValue(filter, params[filter.property])])
    ));
  }

  private parseFilterValue({ type, valueType = type === 'number' ? 'number' : 'string' }: TableFilter, value: string | undefined) {
    if(value === undefined) return null;
    switch(valueType) {
      case 'number': return Number.isFinite(Number(value)) ? Number(value) : null;
      case 'boolean': return value === 'true' ? true : value === 'false' ? false : null;
      default: return value;
    }
  }

  private writeParams() {
    const params: Params = {};
    const add = (name: string, value: any) => params[name] = String(value);
    if(this.search) add('search', this.search);
    Object.entries(this._filterValues()).filter(([property]) => !this.isLocked(property)).forEach(([property, value]) => add(property, value));
    if(this.sort?.active && this.sort.direction) {
      add('sortBy', this.sort.active);
      add('sortDirection', this.sort.direction);
    }
    if(this.pageIndex() > 0) add('page', this.pageIndex());
    if(this.pageSize() !== this.pageSizeOptions()[0]) add('pageSize', this.pageSize());
    this.writtenParams = JSON.stringify(params);
    this.router.navigate([], { relativeTo: this.route, queryParams: params, replaceUrl: true });
  }

  /** The sort directive is created after the URL is read, so this is called when either of them changes. */
  private applySort() {
    if(!this.sort || !this.sortState) return;
    this.sort.active = this.sortState.active;
    this.sort.direction = this.sortState.direction;
    this.sort._stateChanges.next();
  }

  // Data

  private async load() {
    const queryLoader = this.queryLoader();
    if(!queryLoader) return;
    this.expandedElement.set(null);
    const query: TableQuery = { ...this.filterValues() };
    if(this.sort?.active && this.sort.direction) {
      query.sortBy = this.sort.active;
      query.sortDirection = this.sort.direction;
    }
    if(this.usePagination()) {
      query.limit = this.pageSize();
      query.offset = this.pageIndex() * this.pageSize();
    }
    if(this.useSearch() && this.search) {
      query.search = this.search;
    }
    const sequence = ++this.loadSequence;
    this.isLoadingResults.set(true);
    let result: Paginated<T> = { rows: [], count: 0 };
    let isError = false;
    try {
      result = await firstValueFrom(queryLoader(query));
    } catch {
      // The error itself is shown by the HTTP interceptor
      isError = true;
    }
    // Ignore results that arrive after those of a newer query
    if(sequence !== this.loadSequence) return;
    this.isLoadingResults.set(false);
    this.isError.set(isError);
    this.count.set(result.count);
    this.dataSource = result.rows;
    if(result.rows.length === 0 && result.count > 0) {
      // The page does not exist anymore
      this.pageIndex.set(Math.ceil(result.count / this.pageSize()) - 1);
      this.onQueryChange();
    }
  }

}

export type FilterValues = Record<string, any>;

export interface TableFilter<T = any> {
  property: string;
  name: string;
  icon: string;
  /** By default, the value is picked from the options. */
  type?: SearchFilterType;
  options?: Option<T>[] | Observable<Option<T>[]> | ((values: FilterValues) => Option<T>[] | Observable<Option<T>[]>);
  /** How the value is read from the URL */
  valueType?: 'string' | 'number' | 'boolean';
  /** The value is cleared when one of these filters changes. They have to be listed before this one. */
  dependsOn?: string[];
  /** The value is also cleared when the filter is hidden. */
  visible?: (values: FilterValues) => boolean;
}

export interface Option<T = any> {
  label: string;
  value: T;
}

export type TableQuery = FilterValues & {
  search?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
};

export type TableQueryLoader<T> = (query: TableQuery) => Observable<Paginated<T>>;
