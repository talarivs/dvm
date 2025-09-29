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
  AfterViewInit,
  OnDestroy,
  Output,
} from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatExpansionModule } from '@angular/material/expansion';
import { FormsModule } from '@angular/forms';
import {
  auditTime,
  filter,
  Subject,
  Subscription,
  takeUntil,
} from 'rxjs';
import { CommonModule } from '@angular/common';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalService } from '../../shared-services/global.service';
import { MtxTooltipModule } from '@ng-matero/extensions/tooltip';
import { TooltiptableComponent } from '../tooltiptable/tooltiptable.component';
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
export class TreeDrillDownComponent implements OnInit, AfterViewInit, OnDestroy {
  scoreTree: any;
  title: string = '';
  def: any;
  scores: any;
  @Input() data: any;
  @Output() simulate = new EventEmitter<void>();
   

  filters: any;
  productId: any;
  showCard = true;

  public hasError = false;
  public errorMessage = '';

  private destroy$ = new Subject<void>();
  private bubbleClickSub?: Subscription;
  private previousExpansionState: any[] = [];

  productPortfolio: string = '';
  portfolioOptions: any = ['GROWTH', 'CORE/NICHE', 'CAUTION ZONE', 'HARVEST', 'UNKNOWN'];

  constructor(
    private service: ConfigService,
    private cdr: ChangeDetectorRef,
    private filterState: GlobalService
  ) {}

  /** only true for the Set Future Expectations widget */
  private get isSFE(): boolean {
    return !!this.data?.SetFutureExpectations;
  }

  ngOnInit() {
    this.service.getScores().subscribe((scores) => (this.scores = scores));
    this.service.getDef().subscribe((def) => (this.def = def));

    if(this.isSFE==true){
     this.service.drilldownData$.subscribe((newData: any) => {
          console.log('New drilldown data received: in INIT', newData);
        if (!newData) return;

        if (this.isSFE) {
          this.handleSfeData(newData);
        } else if (newData?.data) {
          if (this.previousExpansionState.length) {
            this.reapplyExpandedState(newData.data, this.previousExpansionState);
          }
          this.scoreTree = [...newData.data];
          this.previousExpansionState = JSON.parse(JSON.stringify(newData.data));
          this.cdr.detectChanges();
        } else {
          if (this.previousExpansionState.length) {
            this.reapplyExpandedState(newData, this.previousExpansionState);
          }
          this.scoreTree = [...newData];
          this.previousExpansionState = JSON.parse(JSON.stringify(newData));
          this.cdr.detectChanges();
        }
      });
    }

    this.service.drilldownTiltle$.subscribe((data: any) => {

      if(this.isSFE==true)
      {
        data='Set Future Expectations';
          if (data) {
            console.log('Drilldown title data inside if: sfe true', data);
        this.title = data;
        this.cdr.detectChanges();
      }
      }
      else{
          if (data) {
            console.log('Drilldown title data inside else: sfe false', data);
        this.title = data;
        this.cdr.detectChanges();
      }
      }
      console.log('Drilldown title data:', data);
    
    
    });
    // this.service.drilldownData$(null); // Clear previous data

    if (this.data?.close) {
      this.bubbleClickSub = this.service.bubbleClick$.subscribe((widgetId) => {
        this.showCard = widgetId === this.data.showOnSelectionOf;
        this.cdr.detectChanges();
      });
    }
     if (this.data.updateOnclick) {
     
    } else {
      this.filterState.filters$
        .pipe(
          auditTime(1000),
          filter((filters) => filters !== null && filters !== undefined),
          takeUntil(this.destroy$)
        )
        .subscribe((filters) => {
          this.filters = { ...filters.filter };
          this.loadAndRenderChart(filters.filter);
        });
    }
  }

  ngAfterViewInit() {
    if (this.data.updateOnclick) {
      this.service.drilldownData$.subscribe((newData: any) => {
          console.log('New drilldown data received:', newData);
        if (!newData) return;

        if (this.isSFE) {
          this.handleSfeData(newData);
        } else if (newData?.data) {
          if (this.previousExpansionState.length) {
            this.reapplyExpandedState(newData.data, this.previousExpansionState);
          }
          this.scoreTree = [...newData.data];
          this.previousExpansionState = JSON.parse(JSON.stringify(newData.data));
          this.cdr.detectChanges();
        } else {
          if (this.previousExpansionState.length) {
            this.reapplyExpandedState(newData, this.previousExpansionState);
          }
          this.scoreTree = [...newData];
          this.previousExpansionState = JSON.parse(JSON.stringify(newData));
          this.cdr.detectChanges();
        }
      });
    } else {
      this.filterState.filters$
        .pipe(
          auditTime(1000),
          filter((filters) => filters !== null && filters !== undefined),
          takeUntil(this.destroy$)
        )
        .subscribe((filters) => {
          this.filters = { ...filters.filter };
          this.loadAndRenderChart(filters.filter);
        });
    }
  }

  private handleSfeData(newData: any) {
    const respKey: string | undefined = this.data?.respKey;

    const rawArr = Array.isArray(newData)
      ? newData
      : respKey && Array.isArray(newData?.[respKey])
      ? newData[respKey]
      : [];

    const first = rawArr?.[0] || {};
    const tree = Array.isArray(first?.drillDownTree) ? first.drillDownTree : rawArr;

    const pf = first?.product_portfolio ?? first?.productPortfolio;
    if (pf != null && pf !== '') {
      const opts = (this.data?.portfolioOptions || this.portfolioOptions) as string[];
      const match = opts.find((o) => o.toLowerCase() === String(pf).toLowerCase());
      this.productPortfolio = match || '';
    }

    if (this.previousExpansionState.length) {
      this.reapplyExpandedState(tree, this.previousExpansionState);
    }
    this.scoreTree = [...tree];
    this.previousExpansionState = JSON.parse(JSON.stringify(tree));
    this.cdr.detectChanges();
  }



private loadAndRenderChart(filters?: any): void {
  // 🚫 Skip API call when SFE is true or undefined
  if (this.isSFE || this.data?.SetFutureExpectations === undefined) {
    return;
  }  
  this.service.getApi(this.data.apiUrl, this.data.functionName, filters, this.data).subscribe({
    next: (res) => {
      if (!this.data.periodType) {
        this.scoreTree = this.data?.responseKey ? res[0][this.data.responseKey] : res;
      } else {
        this.hasError = false;

        if (this.data.periodType == 'combined') {
          this.scoreTree = this.mergeDrillDownTrees(res.responseData);
          this.productId = res.responseData[0]?.productId;
        } else {
          const match = res.responseData?.find(
            (item: any) => item?.periodType === this.data.periodType
          );
          this.productId = match?.productId;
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
      }
    },
    error: () => {
      this.hasError = true;
      this.errorMessage = 'No data found for the selected filters.';
    },
  });
}


  // private loadAndRenderChart(filters?: any): void {
  //   this.service.getApi(this.data.apiUrl , this.data.functionName, filters, this.data).subscribe({
  //     next: (res) => {
  //       if (!this.data.periodType) {
  //         this.scoreTree = this.data?.responseKey ? res[0][this.data.responseKey] : res;
  //       } else {
  //         this.hasError = false;

  //         if (this.data.periodType == 'combined') {
  //           this.scoreTree = this.mergeDrillDownTrees(res.responseData);
  //           this.productId = res.responseData[0]?.productId;
  //         } else {
  //           const match = res.responseData?.find(
  //             (item: any) => item?.periodType === this.data.periodType
  //           );
  //           this.productId = match?.productId;
  //           if (match?.drillDownTree) {
  //             this.scoreTree = Array.isArray(match.drillDownTree)
  //               ? match.drillDownTree
  //               : [match.drillDownTree];
  //           } else {
  //             this.scoreTree = [];
  //             this.hasError = true;
  //             this.errorMessage = 'No data found for the selected filters.';
  //           }
  //         }
  //       }
  //     },
  //     error: () => {
  //       this.hasError = true;
  //       this.errorMessage = 'No data found for the selected filters.';
  //     },
  //   });
  // }

  mergeDrillDownTrees(data: any[]) {
    function mergeNodes(startNode: any, endNode: any): any {
      const merged: any = {
        name: startNode?.name || endNode?.name,
        score: startNode?.score ?? null,
        endScore: endNode?.score ?? null,
      };

      if (startNode?.children || endNode?.children) {
        const allNames = new Set([
          ...(startNode?.children?.map((c: any) => c.name) || []),
          ...(endNode?.children?.map((c: any) => c.name) || []),
        ]);

        merged.children = Array.from(allNames).map((name) =>
          mergeNodes(
            startNode?.children?.find((c: any) => c.name === name),
            endNode?.children?.find((c: any) => c.name === name)
          )
        );
      }
      return merged;
    }

    const startTree = data.find((d) => d.periodType === 'START')?.drillDownTree || [];
    const endTree = data.find((d) => d.periodType === 'END')?.drillDownTree || [];

    const allNames = new Set([...startTree.map((n: any) => n.name), ...endTree.map((n: any) => n.name)]);

    return Array.from(allNames).map((name) =>
      mergeNodes(
        startTree.find((n: any) => n.name === name),
        endTree.find((n: any) => n.name === name)
      )
    );
  }

  /** SFE: which nodes are text (not numeric)? */
  isTextNode(node: any): boolean {
    return node?.name === 'Largest OEM' || node?.name === 'Key Market' || node?.name === 'Certification Config';
  }

  validateScore(eventOrValue: Event | string | number, node: any): void {
    if (this.isSFE && this.isTextNode(node)) {
      let val: string;
      if (typeof eventOrValue === 'string' || typeof eventOrValue === 'number') {
        val = String(eventOrValue);
      } else {
        val = (eventOrValue.target as HTMLInputElement).value;
      }
      node.simulatedScore = val;
      this.scoreTree = JSON.parse(JSON.stringify(this.scoreTree));
      this.cdr.detectChanges();
      this.service.setSimulatedData(this.scoreTree);
      return;
    }

    let value: number;
    if (typeof eventOrValue === 'string' || typeof eventOrValue === 'number') {
      value = Number(eventOrValue);
    } else {
      const input = eventOrValue.target as HTMLInputElement;
      value = parseFloat(input.value);
    }

    if (Number.isNaN(value)) {
      if (eventOrValue instanceof Event) {
        const input = eventOrValue.target as HTMLInputElement;
        input.value = (node.simulatedScore ?? node.score ?? '').toString();
      }
      return;
    }

    const hasMax = this.scores?.includes(node.name);
    const max = hasMax ? 10 : Infinity;

    if (value < 0.1) value = 0.1;
    else if (value > max) value = max;

    if (eventOrValue instanceof Event) {
      const input = eventOrValue.target as HTMLInputElement;
      input.value = value.toString();
    }

    if (node.name === 'Actual Revenue ($M)') {
      this.scoreTree[1].children[0].children[0].simulatedScore = value;
      this.scoreTree[0].children[2].children[3].simulatedScore = value;
    } else {
      node.simulatedScore = value;
    }

    this.scoreTree = JSON.parse(JSON.stringify(this.scoreTree));
    this.cdr.detectChanges();
    this.service.setSimulatedData(this.scoreTree);
  }

  onPortfolioChange(value: string) {
    this.productPortfolio = value;
    if (value && value.trim().length) {
      this.service.setSfeMetaFromSelections?.({ final_em: [value.trim()] });
    }
  }

  // onSave(): void {
  //   if (!this.isSFE) return;

  //   const edited = JSON.parse(JSON.stringify(this.scoreTree));
  //   const cf = this.data?.currentFilters || {};
  //   const cache = (this.service as any).sfeMetaCache || {};

  //   const meta = {
  //     quarter_year: cf.quarter_year || cache.quarter_year || '',
  //     product_category: cf.product_category || cache.product_category || '',
  //     product_platform: cf.product_platform || cache.product_platform || '',
  //     productPortfolio:
  //       cf.productPortfolio || this.productPortfolio || cache.productPortfolio || '',
  //     product_id: cf.product_id || cache.product_id || undefined,
  //   };

  //   const saveUrl: string = this.data?.saveUrl || '/platform/api/v1/tml';

  //   this.service.saveFutureExpectations(meta, edited, saveUrl).subscribe({
  //     next: (res) => console.log('[SFE] Saved!', res),
  //     error: (err) => console.error('[SFE] Save failed', err),
  //   });
  // }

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


    onSave(): void {
    // Only for Set Future Expectations
    console.log('onSave called');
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

  getToolTip(name: string): string {
    return this.def?.[name] || 'No definition available';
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

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.bubbleClickSub) {
      this.bubbleClickSub.unsubscribe();
    }
  }
}
