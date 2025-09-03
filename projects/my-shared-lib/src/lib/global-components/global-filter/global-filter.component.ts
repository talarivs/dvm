import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { FormsModule } from '@angular/forms';
import { GlobalService } from '../../shared-services/global.service';
import { SortUtilService } from '../../utils/sort-util.service';
@Component({
  selector: 'app-global-filter',
  imports: [
    MatFormFieldModule,
    CommonModule,
    MatSelectModule,
    MatIconModule,
    NgxMatSelectSearchModule,
    FormsModule
  ],
  templateUrl: './global-filter.component.html',
  styleUrl: './global-filter.component.scss'
})
export class GlobalFilterComponent {
  selectedMarket = ['All'];
  selectedEngine = ['All'];
  market = [];
  engine: any = [];
  filteredEngines = [];
  @Input() config!: any;
  constructor(
    private service: GlobalService,
    private sortUtil: SortUtilService,

  ) { }
  ngOnInit() {
    const savedFilters = this.service.getCurrentFilters();
    if (savedFilters) {
      this.selectedMarket = savedFilters.segment?.length ? savedFilters.segment : ['All'];
      this.selectedEngine = savedFilters.platform?.length ? savedFilters.platform : ['All'];
    } else {
      this.selectedMarket = ['All'];
      this.selectedEngine = ['All'];
    }
    this.service.getMarketSeg().subscribe((data: any) => {
      this.market = data.responseData[0].segments;
      this.getEngine();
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

  // Toggle all market selection
  toggleAllMarketSelection() {
    if (
      this.selectedMarket.includes('All') ||
      this.selectedMarket.length == 0
    ) {
      this.selectedMarket = ['All'];
    } else {
      this.selectedMarket = [];
    }
    this.getEngine();
    this.emitFilters()
  }

  // Handle individual market selection toggle
  tosslePerOneMarket() {
    if (this.selectedMarket.includes('All')) {
      this.selectedMarket = this.selectedMarket.filter(
        (engine) => engine !== 'All'
      );
    }
    if (
      this.selectedMarket.length === this.market.length ||
      this.selectedMarket.length == 0
    ) {
      this.selectedMarket = ['All']; // Add "All" if all are selected
    }
    this.getEngine();
    this.emitFilters()
  }

  // Toggle all engine selection
  toggleAllEngineSelection() {
    if (
      this.selectedEngine.includes('All') ||
      this.selectedEngine.length == 0
    ) {
      this.selectedEngine = ['All'];
    } else {
      this.selectedEngine = [];
    }
    this.emitFilters()
  }

  // Handle individual engine selection toggle
  tosslePerOneEngine() {
    if (this.selectedEngine.includes('All')) {
      this.selectedEngine = this.selectedEngine.filter(
        (engine) => engine !== 'All'
      );
    }
    if (
      this.selectedEngine.length === this.engine.length ||
      this.selectedEngine.length == 0
    ) {
      this.selectedEngine = ['All']; // Add "All" if all are selected
    }
    this.emitFilters()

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
    this.getEngine();
    this.emitFilters()
  }

  emitFilters() {
    const where: any[] = [
      {
        attributeName: 'final_em',
        operator: 'IN',
        attributeValue: this.selectedEngine.includes('All')?[]:this.selectedEngine,
        logicalOperator: 'AND'
      },
      {
        attributeName: 'cleaned_vertical',
        operator: 'IN',
        attributeValue: this.selectedMarket.includes('All')?[]:this.selectedMarket,
        logicalOperator: 'AND'
      }
    ];
    this.service.setFilters(where);
  }
}
