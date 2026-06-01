import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NumberStatsComponent } from '../../../projects/my-app/src/app/number-stats/number-stats.component';
import { GlobalDropdownComponent } from '../../global-components/global-dropdown/global-dropdown.component';
import { MultiselectToggle } from '../../global-components/multiselect-toggle/multiselect-toggle';

@Component({
  selector: 'app-pat-haul-truck-screen',
  standalone: true,
  imports: [CommonModule, FormsModule, GlobalDropdownComponent, MultiselectToggle, NumberStatsComponent],
  templateUrl: './pat-haul-truck-screen.component.html',
  styleUrl: './pat-haul-truck-screen.component.scss',
})
export class PatHaulTruckScreenComponent implements OnInit, AfterViewInit, OnDestroy {
  private static readonly GAP_DEBUG_KEY = 'PAT_WHITE_SPACE_GAP_DEBUG_V1';

  @Input() data: any;
  @ViewChild('noteCardRef') noteCardRef?: ElementRef<HTMLElement>;
  @ViewChild('topStatHostRef', { read: ElementRef }) topStatHostRef?: ElementRef<HTMLElement>;

  filterSelections: Record<string, any> = {};
  variableInputs: Array<{ label: string; value: number; step?: number }> = [];
  maintenanceRows: Array<{ label: string; value: string | number; override?: string }> = [];
  optionalParts: Array<{ label: string; selected?: boolean }> = [];
  overhaulParts: Array<{ label: string; selected?: boolean }> = [];
  costRows: Array<any> = [];
  editableRows: Array<{ label: string; value: number; override: number }> = [];
  toggleSelections: Record<string, string[]> = {};
  private debugRafId: number | null = null;

  ngOnInit(): void {
    this.resetState();
  }

  ngAfterViewInit(): void {
    this.registerGapDebugHook();
    this.scheduleGapDebugLog('after-view-init');
  }

  ngOnDestroy(): void {
    if (this.debugRafId !== null) {
      cancelAnimationFrame(this.debugRafId);
      this.debugRafId = null;
    }
  }

  get headerFilters(): any[] {
    return this.data?.headerFilters || [];
  }

  get topStat(): any {
    return this.data?.topStatCard || {};
  }

  get bottomStats(): any[] {
    return this.data?.bottomStats || [];
  }

  get noteText(): string {
    return this.data?.topNote || this.topStat?.note || '';
  }

  get optionalPartsTotal(): number {
    return Number(this.data?.optionalPartsTotal || 0);
  }

  resetFilters(): void {
    this.resetState();
  }

  onToggleSelectionChange(selection: Record<string, string[]>): void {
    this.toggleSelections = selection;
  }

  trackByLabel(index: number, item: { label?: string; name?: string; title?: string }): string {
    return item.label || item.name || item.title || String(index);
  }

  private resetState(): void {
    this.filterSelections = {};
    this.variableInputs = (this.data?.variableInputs || []).map((item: any) => ({ ...item }));
    this.maintenanceRows = (this.data?.maintenanceRows || []).map((item: any) => ({ ...item }));
    this.optionalParts = (this.data?.optionalParts || []).map((item: any) => ({ ...item }));
    this.overhaulParts = (this.data?.overhaulParts || []).map((item: any) => ({ ...item }));
    this.costRows = (this.data?.costTable?.rows || []).map((item: any) => ({ ...item }));
    this.editableRows = (this.data?.editableTable?.rows || []).map((item: any) => ({ ...item }));
    this.toggleSelections = { ...(this.data?.toggleConfig?.selected || {}) };

    this.headerFilters.forEach((filter: any) => {
      this.filterSelections[filter.key] =
        filter.defaultValue ?? (filter.isMultiSelect ? [] : filter.options?.[0] ?? null);
    });
  }

  private registerGapDebugHook(): void {
    (window as any).__PAT_WHITE_SPACE_GAP_DEBUG__ = (reason = 'manual-trigger') => {
      this.logGapDebug(reason);
    };
  }

  private scheduleGapDebugLog(reason: string): void {
    this.debugRafId = requestAnimationFrame(() => {
      this.debugRafId = requestAnimationFrame(() => {
        this.logGapDebug(reason);
        this.debugRafId = null;
      });
    });
  }

  private logGapDebug(reason: string): void {
    const noteCard = this.noteCardRef?.nativeElement;
    const statHost = this.topStatHostRef?.nativeElement;
    const statRoot = statHost?.querySelector('.number-stats') as HTMLElement | null;
    const statCard = statHost?.querySelector('.stat-card') as HTMLElement | null;
    const statContent = statHost?.querySelector('.card-content') as HTMLElement | null;
    const noteLine = noteCard?.querySelector('.note-line') as HTMLElement | null;

    if (!noteCard || !statHost) {
      console.warn(`[${PatHaulTruckScreenComponent.GAP_DEBUG_KEY}] missing debug refs`, {
        hasNoteCard: !!noteCard,
        hasStatHost: !!statHost,
        reason,
      });
      return;
    }

    const payload = {
      reason,
      widgetId: this.data?.widgetId || null,
      noteCard: this.measureElement(noteCard),
      noteLine: this.measureElement(noteLine),
      topStatHost: this.measureElement(statHost),
      numberStatsRoot: this.measureElement(statRoot),
      statCard: this.measureElement(statCard),
      cardContent: this.measureElement(statContent),
      gapEstimatePx: this.computeGapEstimate(noteCard, noteLine, statCard),
    };

    console.group(`[${PatHaulTruckScreenComponent.GAP_DEBUG_KEY}] top stat whitespace`);
    console.log(payload);
    console.groupEnd();
  }

  private measureElement(element: HTMLElement | null): any {
    if (!element) {
      return null;
    }

    const rect = element.getBoundingClientRect();
    const styles = getComputedStyle(element);

    return {
      className: element.className || null,
      clientHeight: element.clientHeight,
      offsetHeight: element.offsetHeight,
      rectHeight: Number(rect.height.toFixed(2)),
      scrollHeight: element.scrollHeight,
      display: styles.display,
      height: styles.height,
      minHeight: styles.minHeight,
      maxHeight: styles.maxHeight,
      paddingTop: styles.paddingTop,
      paddingBottom: styles.paddingBottom,
      marginTop: styles.marginTop,
      marginBottom: styles.marginBottom,
      alignItems: styles.alignItems,
      justifyContent: styles.justifyContent,
      flexDirection: styles.flexDirection,
      gap: styles.gap,
    };
  }

  private computeGapEstimate(
    noteCard: HTMLElement,
    noteLine: HTMLElement | null,
    statCard: HTMLElement | null,
  ): number {
    const noteLineHeight = noteLine?.getBoundingClientRect().height || 0;
    const statCardHeight = statCard?.getBoundingClientRect().height || 0;
    const noteCardRect = noteCard.getBoundingClientRect();
    return Number(Math.max(0, noteCardRect.height - noteLineHeight - statCardHeight).toFixed(2));
  }
}
