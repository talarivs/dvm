import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import {
  trigger,
  state,
  style,
  transition,
  animate,
} from '@angular/animations';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatTableModule } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { ConfigService } from '../services/config.service';
import { GlobalService } from '../services/global.service';
import { BubbleComponent } from '../components/bubble/bubble.component';
import { DetailsPopUpComponent } from '../components/details-pop-up/details-pop-up.component';
import { DrilldownComponent } from '../components/drilldown/drilldown.component';
import { SortUtilService } from '../components/sort-util.service';



@Component({
  selector: 'app-product-metrics',
  imports: [
    BubbleComponent,
    DrilldownComponent,
    MatFormFieldModule,
    MatSelectModule,
    CommonModule,
    MatIconModule,
    FormsModule,
    MatTableModule,
    MatCardModule,
    MatDividerModule,
    NgxMatSelectSearchModule,
  ],
  templateUrl: './product-metrics.component.html',
  styleUrl: './product-metrics.component.scss',
  animations: [
    trigger('drilldownAnim', [
      state(
        'hidden',
        style({
          opacity: 0,
          transform: 'translateX(20px)',
          display: 'none',
        })
      ),
      state(
        'visible',
        style({
          opacity: 1,
          transform: 'translateX(0)',
          display: 'block',
        })
      ),
      transition('hidden => visible', [
        style({ display: 'block' }),
        animate('300ms ease-out'),
      ]),
      transition('visible => hidden', [
        animate(
          '200ms ease-in',
          style({
            opacity: 0,
            transform: 'translateX(20px)',
          })
        ),
      ]),
    ]),
  ],
})
export class ProductMetricsComponent {
  filteredEngines = [];
  constructor(
    private cdr: ChangeDetectorRef,
    private service: ConfigService,
    private dialog: MatDialog,
    private sortUtil: SortUtilService,
    private filterState: GlobalService
  ) {}
  market = [];
  engine:any = [];
  status = [
    { value: 'exceeds', viewValue: 'Exceeds Expectation' },
    { value: 'meets', viewValue: 'Meets Expectation' },
    { value: 'under', viewValue: 'Under Performing' },
  ];
  selectedMarket = ['All'];
  selectedEngine = ['All'];
  selectedStatus = ['All'];

  @ViewChild('childRef') childComponent!: BubbleComponent;

  ngOnInit() {
    this.service.getMarketSeg().subscribe((data: any) => {
      this.market = data.responseData[0].segments;;
      this.getEngine();
    });
  //   this.filterState.filters$.subscribe(filters => {
  //       this.selectedMarket = filters.segment;
  //       this.selectedEngine=filters.platform;
  // });
  }
  openPopUp() {
    const data: any = localStorage.getItem('filteredData');
    this.dialog.open(DetailsPopUpComponent, {
      width: '1000px',
      data: this.childComponent.getStatusTable(JSON.parse(data)),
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
      model=model.responseData[0].engineModels;
      this.engine = this.sortUtil.sortByFirstNumber(model);
      this.filteredEngines = this.engine;
      if (this.selectedEngine.every((val) => !model.includes(val))) {
        this.selectedEngine = ['All'];
      }
      this.childComponent.getChartData(
        this.selectedMarket,
        this.selectedStatus
      );
      this.cdr.detectChanges();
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
    this.childComponent.handleSelection(
      this.selectedEngine,
      this.selectedStatus
    );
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
    this.childComponent.handleSelection(
      this.selectedEngine,
      this.selectedStatus
    );
  }

  filterEngineSelection(text: string) {
    if(this.selectedEngine.includes('All'))
    {
     this.selectedEngine = ['All'];
    }
    this.filteredEngines = this.engine.filter((item: any) => {
      return item.trim().toLowerCase().indexOf(text.trim().toLowerCase()) != -1;
    });
  }

  toggleAllStatusSelection() {
    if (
      this.selectedStatus.includes('All') ||
      this.selectedStatus.length == 0
    ) {
      this.selectedStatus = ['All'];
    } else {
      this.selectedStatus = [];
    }
    this.childComponent.handleSelection(
      this.selectedEngine,
      this.selectedStatus
    );
  }

  tosslePerOneStatus() {
    if (this.selectedStatus.includes('All')) {
      this.selectedStatus = this.selectedStatus.filter(
        (status) => status !== 'All'
      );
    }
    if (
      this.selectedStatus.length === this.status.length ||
      this.selectedStatus.length == 0
    ) {
      this.selectedStatus = ['All'];
    }
    this.childComponent.handleSelection(
      this.selectedEngine,
      this.selectedStatus
    );
  }

  resetSelection() {
    this.selectedEngine = ['All'];
    this.selectedMarket = ['All'];
    this.selectedStatus = ['All'];
    this.getEngine();
  }

  showDrilldown = false;

  onBubbleClick() {
    this.showDrilldown = true;
    this.cdr.detectChanges();
  }

  closeDrilldown() {
    this.showDrilldown = false;
    this.cdr.detectChanges();
  }
}
