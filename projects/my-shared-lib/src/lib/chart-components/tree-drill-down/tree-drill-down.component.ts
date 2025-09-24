import {
  trigger,
  state,
  style,
  transition,
  animate,
} from '@angular/animations';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
} from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatExpansionModule } from '@angular/material/expansion';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import {
  auditTime,
  debounceTime,
  filter,
  Subject,
  Subscription,
  takeUntil,
} from 'rxjs';
import { CommonModule } from '@angular/common';
import { ConfigService } from '../../shared-services/config.service';
import { MtxTooltipModule } from '@ng-matero/extensions/tooltip';
import { TooltiptableComponent } from '../tooltiptable/tooltiptable.component';
import { GlobalService } from '../../shared-services/global.service';
import { DataErrorComponent } from '../../global-components/data-error/data-error.component';

@Component({
  selector: 'app-tree-drill-down',
  imports: [
    CommonModule,
    MatExpansionModule,
    MatIconModule,
    MatTooltipModule,
    FormsModule,
    MtxTooltipModule,
    TooltiptableComponent,
    DataErrorComponent,
  ],
  templateUrl: './tree-drill-down.component.html',
  styleUrl: './tree-drill-down.component.scss',
  animations: [
    trigger('expandCollapse', [
      state('collapsed', style({ height: '0px', opacity: 0 })),
      state('expanded', style({ height: '*', opacity: 1 })),
      transition('collapsed <=> expanded', animate('300ms ease-in-out')),
    ]),
  ],
})
export class TreeDrillDownComponent {
  scoreTree: any;
  title: string = '';
  def: any;
  scores: any;
  @Input() data: any;
  filters: any;
  public hasError = false;
  public errorMessage = '';
  productId: any;
  constructor(
    private service: ConfigService,
    private cdr: ChangeDetectorRef,
    private filterState: GlobalService
  ) {}

  private destroy$ = new Subject<void>();
  private previousExpansionState: any[] = [];
  @Output() simulate = new EventEmitter<void>();
  private bubbleClickSub?: Subscription;
  showCard = true;
  productPortfolio: string = '';
  portfolioOptions: any=  ['GROWTH','CORE/NICHE','CAUTION ZONE','HARVEST','UNKNOWN'];


  /** only true for the Set Future Expectations widget */
  private get isSFE(): boolean {
    return !!this.data?.SetFutureExpectations;
  }

  ngAfterViewInit() {
    this.service.getScores().subscribe((scores) => {
      this.scores = scores;
    });
    if (this.data.updateOnclick) {
      this.service.getDef().subscribe((def) => {
        this.def = def;
      });

      this.service.drilldownTiltle$.subscribe((data: any) => {
        if (data) {
          this.title = data;
          this.cdr.detectChanges();
        }
      });

    this.service.drilldownData$.subscribe((newData: any) => {
      if (!newData) return;

      // SFE: API returns an object keyed by respKey (e.g., "productmetrics-drilldown-read")
      if (this.isSFE) {
         const respKey: string | undefined = this.data?.respKey;

  // raw array or { [respKey]: array }
  const rawArr = Array.isArray(newData)
    ? newData
    : (respKey && Array.isArray(newData?.[respKey])) ? newData[respKey] : [];

  // NEW: if the API sends [{ product_portfolio, drillDownTree }], unwrap those
  const first = rawArr?.[0] || {};
  const tree = Array.isArray(first?.drillDownTree) ? first.drillDownTree : rawArr;

  // NEW: set productPortfolio from API if present (handles snake/camel)
// Pre-select portfolio from API only if it matches one of the allowed options
const pf = first?.product_portfolio ?? first?.productPortfolio;
if (pf != null && pf !== '') {
  const opts = (this.data?.portfolioOptions || this.portfolioOptions) as string[];
  const match = opts.find(o => o.toLowerCase() === String(pf).toLowerCase());
  this.productPortfolio = match || '';
}


  if (this.previousExpansionState.length) {
    this.reapplyExpandedState(tree, this.previousExpansionState);
  }
  this.scoreTree = [...tree];
  this.previousExpansionState = JSON.parse(JSON.stringify(tree));
  this.cdr.detectChanges();
      }

      // legacy/other dashboards
      if (this.previousExpansionState.length) {
        this.reapplyExpandedState(newData, this.previousExpansionState);
      }
      this.scoreTree = [...newData];
      this.previousExpansionState = JSON.parse(JSON.stringify(newData));
      this.cdr.detectChanges();
    });


    if (this.data?.close) {
      this.bubbleClickSub = this.service.bubbleClick$.subscribe((widgetId) => {
        this.showCard = widgetId === this.data.showOnSelectionOf;
        this.cdr.detectChanges();
      });
    }
  }


  private loadAndRenderChart(filters?: any): void {
    this.service.getApi(this.data.apiUrl,this.data.functionName, filters, this.data).subscribe({
      next: (res) => {
        if (!this.data.periodType) {
          this.scoreTree = this.data?.responseKey
            ? res[0][this.data.responseKey]
            : res;
        } else {
          this.hasError = false;
          const match = res.responseData?.find(
            (item: any) => item?.periodType === this.data.periodType
          );
          this.productId=match?.productId;
          if (match?.drillDownTree) {
            this.scoreTree = Array.isArray(match.drillDownTree)
              ? match.drillDownTree
              : [match.drillDownTree];
          } else {
            this.scoreTree = [];
            this.hasError = true;
            this.errorMessage = 'No data found for the selected filters.';
          }
        }
      },
      error: (err) => {
        this.hasError = true;
        this.errorMessage = 'No data found for the selected filters.';
      },
    });
  }
  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.bubbleClickSub) {
      this.bubbleClickSub.unsubscribe();
    }
  }
  /** SFE: which nodes are text (not numeric)? */
isTextNode(node: any): boolean {
  // Add any other string fields here if they appear later
  return node?.name === 'Largest OEM'
      || node?.name === 'Key Market'
      || node?.name === 'Certification Config';
}


  reapplyExpandedState(newNodes: any[], oldNodes: any[]) {
    for (let i = 0; i < newNodes.length; i++) {
      const newNode = newNodes[i];
      const oldNode = oldNodes[i];
      if (oldNode?.expanded) {
        newNode.expanded = true;
      }
      if (newNode.children?.length && oldNode?.children?.length) {
        this.reapplyExpandedState(newNode.children, oldNode.children);
      }
    }
    this.cdr.detectChanges();
  }

  getToolTip(name: string): string {
    return this.def?.[name] || 'No definition available';
  }

 
  validateScore(eventOrValue: Event | string | number, node: any): void {
  // If this is a text field in SFE, just capture the string and return
  if (this.isSFE && this.isTextNode(node)) {
    let val: string;
    if (typeof eventOrValue === 'string' || typeof eventOrValue === 'number') {
      val = String(eventOrValue);
    } else {
      val = (eventOrValue.target as HTMLInputElement).value;
    }
    node.simulatedScore = val;

    // Force change detection-friendly update
    this.scoreTree = JSON.parse(JSON.stringify(this.scoreTree));
    this.cdr.detectChanges();
    this.service.setSimulatedData(this.scoreTree);
    return;
  }

  // ---------- numeric path (original behavior) ----------
  let value: number;

  if (typeof eventOrValue === 'string' || typeof eventOrValue === 'number') {
    value = Number(eventOrValue);
  } else {
    const input = eventOrValue.target as HTMLInputElement;
    value = parseFloat(input.value);
  }

  // Guard NaN early (keep previous shown value)
  if (Number.isNaN(value)) {
    if (eventOrValue instanceof Event) {
      const input = eventOrValue.target as HTMLInputElement;
      input.value = (node.simulatedScore ?? node.score ?? '').toString();
    }
    return;
  }

  const hasMax = this.scores?.includes(node.name);
  const max = hasMax ? 10 : Infinity;

  // Clamp value between min and max
  if (value < 0.1) value = 0.1;
  else if (value > max) value = max;

  // Update the input if it came from an event
  if (eventOrValue instanceof Event) {
    const input = eventOrValue.target as HTMLInputElement;
    input.value = value.toString();
  }

  // Assign to correct simulatedScore location
  if (node.name === 'Actual Revenue ($M)') {
    this.scoreTree[1].children[0].children[0].simulatedScore = value;
    this.scoreTree[0].children[2].children[3].simulatedScore = value;
  } else {
    node.simulatedScore = value;
  }

  // Force change detection-friendly update
  this.scoreTree = JSON.parse(JSON.stringify(this.scoreTree));
  this.cdr.detectChanges();

  // Broadcast to any listeners that care
  this.service.setSimulatedData(this.scoreTree);
}


  /** NEW (SFE): called from the Product Portfolio input in HTML */
  onPortfolioChange(value: string) {
    this.productPortfolio = value;
    // push into SFE meta cache so saves and future calls can use it
    // (final_em maps to productPortfolio inside the service)
    if (value && value.trim().length) {
      this.service.setSfeMetaFromSelections?.({ final_em: [value.trim()] });
    }
  }

  onSave(): void {
    // Only for Set Future Expectations
    if (!this.isSFE) return;

    // The edited tree (contains the latest values the user typed)
    const edited = JSON.parse(JSON.stringify(this.scoreTree));

    // Prefer parent-provided filters, then component input, then service cache
    const cf = this.data?.currentFilters || {};
    const cache = (this.service as any).sfeMetaCache || {};

    const meta = {
      quarter_year: cf.quarter_year || cache.quarter_year || '',
      product_category: cf.product_category || cache.product_category || '',
      product_platform: cf.product_platform || cache.product_platform || '',
      productPortfolio:
        cf.productPortfolio || this.productPortfolio || cache.productPortfolio || '',
      product_id: cf.product_id || cache.product_id || undefined,
    };

    const saveUrl: string = this.data?.saveUrl || '/platform/api/v1/tml';

    this.service
      .saveFutureExpectations(meta, edited, saveUrl)
      .subscribe({
        next: (res) => console.log('[SFE] Saved!', res),
        error: (err) => console.error('[SFE] Save failed', err),
      });
  }

  getTooltipTableData(name: string) {
    switch (name) {
      case 'Quality Costs as % of Sales Score':
        return {
          headers: ['Interval', 'Score'],
          rows: [
            ['< 1%', 10],
            ['1% - 1.5%', 9],
            ['1.5% - 2%', 8],
            ['2% - 2.5%', 7],
            ['2.5% - 3%', 6],
            ['3% - 3.5%', 5],
            ['3.5% - 4%', 4],
            ['4% - 4.5%', 3],
            ['4.5% - 5%', 2],
            ['> 5%', 1],
          ],
        };
  // case 'Revenue Score':
      // return {
      //   headers: [
      //     'Vertical',
      //     'Quarterly Interval',
      //     'Annual Interval',
      //     'Score',
      //   ],
      //   rows: [
      //     ['MINING', '<4M', '<15M', 1],
      //     ['MINING', '4M-6M', '15M-22.5M', 2],
      //     ['MINING', '6M-8M', '22.5M-30M', 3],
      //     ['MINING', '8M-10M', '30M-37.5M', 4],
      //     ['MINING', '10M-12M', '37.5M-45M', 5],
      //     ['MINING', '12M-14M', '45M-52.5M', 6],
      //     ['MINING', '14M-16M', '52.5M-60M', 7],
      //     ['MINING', '16M-18M', '60M-67.5M', 8],
      //     ['MINING', '18M-20M', '67.5M-75M', 9],
      //     ['MINING', '>20M', '>75M', 10],
      //     ['NON-MINING', '<0.4M', '<1M', 1],
      //     ['NON-MINING', '0.4M-1.2M', '1M-3.4M', 2],
      //     ['NON-MINING', '1.2M-2M', '3.4M-5.8M', 3],
      //     ['NON-MINING', '2M-2.9M', '5.8M-8.1M', 4],
      //     ['NON-MINING', '2.9M-3.7M', '8.1M-10.5M', 5],
      //     ['NON-MINING', '3.7M-4.5M', '10.5M-12.9M', 6],
      //     ['NON-MINING', '4.5M-5.4M', '12.9M-15M', 7],
      //     ['NON-MINING', '5.4M-6.2M', '15M-17.6M', 8],
      //     ['NON-MINING', '6.2M-7M', '17.6M-20M', 9],
      //     ['NON-MINING', '>7M', '>20M', 10],
      //   ],
      // };
      case 'Aftermarket revenue as % of projected entitlement Score':
        return {
          headers: ['%Range', 'Score'],
          rows: [
            ['<25', 1],
            ['25 - 35', 2],
            ['35 - 45', 3],
            ['45 - 55', 4],
            ['55 - 65', 5],
            ['65 - 75', 6],
            ['75 - 80', 7],
            ['80 - 90', 8],
            ['90 - 99', 9],
            ['>99', 10],
          ],
        };
      case 'Profitability % Score':
        return {
          headers: ['Profitability %', 'Score'],
          rows: [
            ['< 20', 1],
            ['20 – 25', 2],
            ['25 – 30', 3],
            ['30 – 35', 4],
            ['35 – 38', 5],
            ['38 – 41', 6],
            ['41 – 44', 7],
            ['44 – 47', 8],
            ['47 – 51', 9],
            ['> 51', 10],
          ],
        };
      case 'Product Cost Score':
        return {
          headers: ['Product Cost', 'Score'],
          rows: [
            ['<30', 10],
            ['30-45', 9],
            ['45-50', 8],
            ['50-60', 7],
            ['60-65', 6],
            ['65-70', 5],
            ['70-80', 4],
            ['80-90', 3],
            ['90-100', 2],
            ['100+', 1],
          ],
        };
      default:
        return null;
    }
  }

  onClose() {
    this.showCard = false;
    this.service.setBubbleClicked('');
  }
}
