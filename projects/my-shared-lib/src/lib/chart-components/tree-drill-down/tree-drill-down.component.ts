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
  OnDestroy,
  OnInit,
  Output,
} from '@angular/core';
import { TemplateRef, ViewChild } from '@angular/core';

import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatExpansionModule } from '@angular/material/expansion';
import { FormsModule } from '@angular/forms';
import { debounceTime, Subject, takeUntil } from 'rxjs';
import { CommonModule } from '@angular/common';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { ViewContainerRef } from '@angular/core';
// import { TooltiptableComponent } from '../../global-components/tooltiptable/tooltiptable.component';

@Component({
  selector: 'app-tree-drill-down',
  imports: [
    CommonModule,
    MatExpansionModule,
    MatIconModule,
    MatTooltipModule,
    FormsModule,
    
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
export class TreeDrillDownComponent implements OnInit, OnDestroy {
  overlayRef!: OverlayRef;
  @Input() data!: any; // will have widgetId, apiUrl etc.
  @ViewChild('tooltipTpl') tooltipTpl!: TemplateRef<any>;

  @Output() simulate = new EventEmitter<void>();

  scoreTree: any;
 
  def: any;
  scores: any;
  show = false;
showTableTooltip: string | null = null;


  private previousExpansionState: any[] = [];
  private simulateSubject = new Subject<void>();
  private destroy$ = new Subject<void>();

  constructor(
    private overlay: Overlay,
  private vcr: ViewContainerRef,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private cdr: ChangeDetectorRef
  ) {
    // listen for filter changes
    this.globalFilterService.filter$.subscribe((filters) => {
      if (Object.keys(filters).length !== 0) {
        this.loadAndRenderTree(filters);
      }
    });
  }

  
  ngOnInit() {
  this.loadAndRenderTree();
   
  this.simulateSubject
    .pipe(debounceTime(500), takeUntil(this.destroy$))
    .subscribe(() => {
      this.simulate.emit();
    });

  // listen for global filters like bar chart
  this.globalFilterService.filter$.subscribe((filters) => {
    if (Object.keys(filters).length !== 0) {
      this.loadAndRenderTree(filters);
    }
  });
}

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Loads API data using ConfigService
   */
 private loadAndRenderTree(filters?: any): void {
  if (!this.data?.apiUrl) return;

  // 1. Load tree data
  this.configService.getConfig(this.data.apiUrl, filters).subscribe({
    next: (res: any) => {
      this.renderTree(res?.[this.data.value]); 
    },
    error: () => {
      console.error('Error loading tree drilldown data');
    },
  });

  // 2. Load tooltip definitions if definitionUrl is provided
  if (this.data?.definitionUrl) {
    this.configService.getConfig(this.data.definitionUrl).subscribe({
      next: (res: any) => {
        this.def = res;
        this.cdr.detectChanges();
      },
      error: () => {
        console.error('Error loading tooltip definitions');
      },
    });
  }
}

getToolTip(name: string): string {
  return this.def?.[name] || 'No definition available';
}

  /**
   * Handles applying new API data to the component
   */
//   private renderTree(treeData?: any): void {
//   if (!treeData) return;
//   this.scoreTree = [...treeData];
//   console.log('Score Tree:', this.scoreTree);
//   this.previousExpansionState = JSON.parse(JSON.stringify(treeData));
//   this.cdr.detectChanges();
// }

private renderTree(treeData?: any): void {
  if (!treeData) return;

  // if wrapped in productId -> drillDownTree
  if (Array.isArray(treeData) && treeData[0]?.drillDownTree) {
    treeData = treeData[0].drillDownTree;
  }

  this.scoreTree = [...treeData];
  console.log('Score Tree:', this.scoreTree);
  this.previousExpansionState = JSON.parse(JSON.stringify(treeData));
  this.cdr.detectChanges();
}


  /**
   * Re-applies expansion state after reload
   */
  private reapplyExpandedState(newNodes: any[], oldNodes: any[]) {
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



  /**
   * Score validation logic
   */
  validateScore(eventOrValue: Event | string | number, node: any): void {
    let value: number;

    if (typeof eventOrValue === 'string' || typeof eventOrValue === 'number') {
      value = Number(eventOrValue);
    } else {
      const input = eventOrValue.target as HTMLInputElement;
      value = parseFloat(input.value);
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

    const updatedTree = JSON.parse(JSON.stringify(this.scoreTree));
    // this.configService.setSimulatedData(updatedTree);
    this.simulateSubject.next();
  }

  /**
   * Tooltip table data logic
   */
  getTooltipTableData(name: string) {
    // console.log('Getting tooltip table data for:', name);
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

  showTooltip(origin: HTMLElement, tpl: TemplateRef<any>) {
  if (this.overlayRef) {
    this.overlayRef.detach();
  }

  const positionStrategy = this.overlay.position()
    .flexibleConnectedTo(origin)
    .withPositions([
      { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -10 }
    ]);

  this.overlayRef = this.overlay.create({
    positionStrategy,
    hasBackdrop: false,
    scrollStrategy: this.overlay.scrollStrategies.reposition(),
    panelClass: 'custom-tooltip-panel'
  });

  this.overlayRef.attach(new TemplatePortal(tpl, this.vcr));
}

hideTooltip() {
  if (this.overlayRef) {
    this.overlayRef.detach();
  }
}
}
