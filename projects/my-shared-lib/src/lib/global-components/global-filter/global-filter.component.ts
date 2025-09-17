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
  currentYear: number = new Date().getFullYear();  // Set default to current year
  nextYear: number = this.currentYear + 1;  
  ngOnInit() {
    this.resetSub = this.service.reset$.subscribe(() => {
      this.resetSelection();
    });
    const savedFilters = this.service.getCurrentFilters();
    this.initializeYear();
    this.setupYearChange();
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

    initializeYear() {
    const savedFilters = this.service.getCurrentFilters();
    if (savedFilters && savedFilters.filter.new_year?.length) {
      this.selectedYear = savedFilters.filter.new_year;
      this.currentYear = parseInt(this.selectedYear[0], 10);
      this.nextYear = this.currentYear + 1;  // Set next year based on saved data
    }
  }
   setupYearChange() {
    const now = new Date();
    const nextYearDate = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0); // First day of next year at 12 AM

    // Calculate time difference in milliseconds
    const timeDiff = nextYearDate.getTime() - now.getTime();

    if (timeDiff > 0) {
      setTimeout(() => {
        this.changeYearToNext();
      }, timeDiff);  // Run at 12 AM on the 1st day of next year
    }
  }


    // Change year to next year when time comes
  changeYearToNext() {
    this.currentYear = new Date().getFullYear();
    this.nextYear = this.currentYear + 1;
    this.selectedYear = [this.nextYear.toString()];
    this.emitFilters();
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
