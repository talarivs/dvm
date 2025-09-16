import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { FormsModule } from '@angular/forms';
import { GlobalService } from '../../shared-services/global.service';
import { SortUtilService } from '../../utils/sort-util.service';
import { Subscription } from 'rxjs';
@Component({
  selector: 'app-global-filter',
  imports: [
    MatFormFieldModule,
    CommonModule,
    MatSelectModule,
    MatIconModule,
    NgxMatSelectSearchModule,
    FormsModule,
  ],
  templateUrl: './global-filter.component.html',
  styleUrl: './global-filter.component.scss',
})
export class GlobalFilterComponent {
  selectedMarket = ['All'];
  selectedEngine = ['All'];
  selectedYear = ['All'];
  market = [];
  engine: any = [];
  year: any = [];
  filteredEngines = [];
  @Input() config!: any;
  private resetSub!: Subscription;
  constructor(
    private service: GlobalService,
    private sortUtil: SortUtilService
  ) {}
  ngOnInit() {
    this.resetSub = this.service.reset$.subscribe(() => {
      console.log('subscribe');
      this.resetSelection();
    });
    const savedFilters = this.service.getCurrentFilters();
    if (savedFilters) {
      this.selectedMarket = savedFilters.filter.cleaned_vertical?.length
        ? savedFilters.filter.cleaned_vertical
        : ['All'];
      this.selectedEngine = savedFilters.filter.final_em?.length
        ? savedFilters.filter.final_em
        : ['All'];
      this.selectedYear = savedFilters.filter.new_year?.length
        ? savedFilters.filter.new_year
        : ['All'];
    } else {
      this.selectedMarket = ['All'];
      this.selectedEngine = ['All'];
      this.selectedYear = ['All'];
    }
    this.service.getMarketSeg().subscribe((data: any) => {
      this.market = data.responseData[0].segments;
      this.getEngine();
    });
    this.service.getYear().subscribe((data: any) => {
      this.year = data.responseData[0].years;
    });
  }

  getEngine() {
    let market: string[] = [];
    if (this.selectedMarket.includes('All')) {
      market = [];
    } else {
      market = this.selectedMarket;
    }
    this.service.getEngineModel(market).subscribe((model: any) => {
      model = model.responseData[0].engineModels;
      this.engine = this.sortUtil.sortByFirstNumber(model);
      this.filteredEngines = this.engine;
      if (this.selectedEngine.every((val) => !model.includes(val))) {
        this.selectedEngine = ['All'];
      }
    });
  }

  ngOnDestroy() {
    this.resetSub.unsubscribe();
  }

  toggleAllSelection(type: string) {
    const selectedKey = `selected${type}` as keyof GlobalFilterComponent;
    const list = this[selectedKey] as string[];

    if (list.includes('All') || list.length === 0) {
      this[selectedKey] = ['All'] as any;
    } else {
      this[selectedKey] = [] as any;
    }

    // Special case for Market → refresh engines
    if (type === 'Market') {
      this.getEngine();
    }

    this.emitFilters();
  }

  togglePerOneSelection(type: string) {
    const selectedKey = `selected${type}` as keyof GlobalFilterComponent;
    const listKey = type.toLowerCase() as keyof GlobalFilterComponent;
    let selected = this[selectedKey] as string[];
    let fullList = this[listKey] as string[];

    if (selected.includes('All')) {
      selected = selected.filter((val: string) => val !== 'All');
    }

    if (selected.length === fullList.length || selected.length === 0) {
      this[selectedKey] = ['All'] as any;
    } else {
      this[selectedKey] = selected as any;
    }

    // Special case for Market → refresh engines
    if (type === 'Market') {
      this.getEngine();
    }

    this.emitFilters();
  }

  filterEngineSelection(text: string) {
    if (this.selectedEngine.includes('All')) {
      this.selectedEngine = ['All'];
    }
    this.filteredEngines = this.engine.filter((item: any) => {
      return item.trim().toLowerCase().indexOf(text.trim().toLowerCase()) != -1;
    });
  }
  resetSelection() {
    this.selectedEngine = ['All'];
    this.selectedMarket = ['All'];
    this.selectedYear = ['All'];
    this.getEngine();
    this.service.resetFilterSelection(false, true);
  }

  emitFilters() {
    this.service.setFilters({
      filter: {
        cleaned_vertical: this.selectedMarket,
        final_em: this.selectedEngine,
        new_year: this.selectedYear,
      },
    });
  }
}
