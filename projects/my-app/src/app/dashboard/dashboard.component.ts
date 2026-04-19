import { AfterViewInit, Component, HostBinding, OnInit, QueryList, ViewChildren, ViewContainerRef } from '@angular/core';
import { HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { WidgetRendererComponent } from '../widget-renderer/widget-renderer.component';
import { ActivatedRoute } from '@angular/router';
import { Subscription, of } from 'rxjs';
import { switchMap, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { GlobalFilterComponent } from '@shared-lib/global-components/global-filter/global-filter.component';
import { ConfigService } from '@shared-lib/shared-services/config.service';
import { GlobalFilterService } from '@shared-lib/shared-services/global-filter-service';
import { PlatformService } from '@shared-lib/shared-services/platform.service.service';
import { ResponsiveLayoutService } from '@shared-lib/shared-services/responsive-layout.service';
import { ThemeService } from '@shared-lib/shared-services/theme.service';
import { CapitalCasePipe } from '@shared-lib/pipes/capital-case.pipe';

@Component({
  selector: 'app-dashboard',
  imports: [
    HttpClientModule,
    WidgetRendererComponent,
    CommonModule,
    GlobalFilterComponent,
    CapitalCasePipe,
  ],
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit, AfterViewInit {
  configurations: any = {};
  dashboardType: any;
  @ViewChildren('chartContainer', { read: ViewContainerRef })
  chartContainers!: QueryList<ViewContainerRef>;
  private subscriptions = new Subscription();

  globalDropdownConfig: any;
  selectedYear: number = 2024;
  configFileName!: string;
  screenFloating = true;

  @HostBinding('class.no-scroll') get noScrollClass() {
    // Use effective state: small screens always get scroll mode
    return !this.responsiveLayoutService.effectiveScreenFloating;
  }

  get effectiveScreenFloating(): boolean {
    return this.responsiveLayoutService.effectiveScreenFloating;
  }

  constructor(
    public configService: ConfigService,
    private route: ActivatedRoute,
    private globalFilterService: GlobalFilterService,
    private platformService: PlatformService,
    private responsiveLayoutService: ResponsiveLayoutService,
    private themeService: ThemeService
  ) {}

  ngOnInit() {
    this.responsiveLayoutService.init();
    this.subscriptions.add(
      this.responsiveLayoutService.reflow$.subscribe(() => {
        if (this.configurations?.pageContent?.length) {
          this.applyWidgetHeightsInPlace(this.configurations);
        }
      })
    );

    const data = this.route.snapshot.data;
    if (data['configFile']) {
      this.configFileName = data['configFile'];
      this.loadCharts();
    } else {
      const projectId = environment.PROJECT_ID;
      const appId = this.route.snapshot.data['dvmWorkflowAppId'];
      if (appId) {
        this.loadDashboardFromApi(projectId, appId);
      }
    }
    this.globalFilterService.updateAllFilters({
      queryParams: {},
      requestParams: {},
      widgetId: null,
    });
    this.globalFilterService.activeFilter = null;

    this.globalFilterService.resetFilterSelection('customer_spec');
  }

  ngAfterViewInit(): void {
    // Dashboard-level auto-resize: watches all chart containers and
    // auto-resizes ECharts instances when their container size changes.
    this.responsiveLayoutService.startChartAutoResize();
  }

  loadDashboardFromApi(projectId: string, appId: string) {
    const configSub = this.platformService
      .getDashboardConfigFromApi(projectId, appId)
      .pipe(
        // Load theme FIRST, then render dashboard (CSS vars ready before charts init)
        switchMap((response: any) => {
          if (!response?.length) return of(null);
          const config = response[0].dvm_workflow_map;
          const themeName = config?.theme || (environment as any).THEME_NAME || 'default';
          return this.themeService.loadTheme(themeName).pipe(
            tap((theme) => {
              this.themeService.initFromLoaded(themeName, theme);
              if (config?.themeOverrides) {
                this.themeService.setDashboardOverrides(config.themeOverrides);
              }
            }),
            switchMap(() => of(config)),
          );
        }),
      )
      .subscribe({
        next: (config: any) => {
          if (!config) return;
          this.configurations = this.applyWidgetHeights(config);
          this.applyScreenFloating(this.configurations);
          this.responsiveLayoutService.setRowCount(this.configurations?.pageContent?.length || 0);
        },
        error: (err) => console.error('Error loading dashboard config:', err),
      });

    this.subscriptions.add(configSub);
  }

  loadCharts() {
    const configSub = this.configService
      .getDashboardConfig(this.configFileName)
      .pipe(
        // Load theme FIRST, then render dashboard (CSS vars ready before charts init)
        switchMap((response: any) => {
          const themeName = response?.theme || (environment as any).THEME_NAME || 'default';
          return this.themeService.loadTheme(themeName).pipe(
            tap((theme) => {
              this.themeService.initFromLoaded(themeName, theme);
              if (response?.themeOverrides) {
                this.themeService.setDashboardOverrides(response.themeOverrides);
              }
            }),
            switchMap(() => of(response)),
          );
        }),
      )
      .subscribe((response) => {
        this.configurations = this.applyWidgetHeights(response);
        this.applyScreenFloating(this.configurations);
        this.responsiveLayoutService.setRowCount(this.configurations?.pageContent?.length || 0);
      });
    this.subscriptions.add(configSub);
  }

  private applyScreenFloating(config: any): void {
    // Default to true (scrolling enabled) if key is not present
    this.screenFloating = config?.screenFloating !== false;
    this.responsiveLayoutService.setScreenFloating(this.screenFloating);
  }

  private applyWidgetHeights(config: any): any {
    if (!config || !Array.isArray(config.pageContent)) {
      return config;
    }

    const updatedPageContent = config.pageContent.map((row: any) => ({
      ...row,
      columns: this.normalizeColumns(row?.columns || []),
    }));

    return {
      ...config,
      pageContent: updatedPageContent,
    };
  }

  private applyWidgetHeightsInPlace(config: any): void {
    if (!config || !Array.isArray(config.pageContent)) {
      return;
    }

    for (const row of config.pageContent) {
      this.applyColumnHeightsInPlace(row?.columns || []);
    }
  }

  private applyColumnHeightsInPlace(columns: any[]): void {
    for (const column of columns) {
      if (column?.type) {
        column.height = this.resolveWidgetHeight(column);
      }

      if (Array.isArray(column?.columns)) {
        this.applyColumnHeightsInPlace(column.columns);
      }

      if (Array.isArray(column?.rows)) {
        for (const nestedRow of column.rows) {
          if (nestedRow?.type) {
            nestedRow.height = this.resolveWidgetHeight(nestedRow);
          }

          if (Array.isArray(nestedRow?.columns)) {
            this.applyColumnHeightsInPlace(nestedRow.columns);
          }

          if (Array.isArray(nestedRow?.rows)) {
            this.applyColumnHeightsInPlace(nestedRow.rows);
          }
        }
      }
    }
  }

  private normalizeColumns(columns: any[]): any[] {
    return columns.map((column: any) => {
      const updatedColumn = { ...column };

      if (updatedColumn?.type) {
        updatedColumn.height = this.resolveWidgetHeight(updatedColumn);
      }

      if (Array.isArray(updatedColumn?.columns)) {
        updatedColumn.columns = this.normalizeColumns(updatedColumn.columns);
      }

      if (Array.isArray(updatedColumn?.rows)) {
        updatedColumn.rows = updatedColumn.rows.map((nestedRow: any) => ({
          ...nestedRow,
          columns: this.normalizeColumns(nestedRow?.columns || []),
          ...(nestedRow?.type
            ? { height: this.resolveWidgetHeight(nestedRow) }
            : {}),
        }));
      }

      return updatedColumn;
    });
  }

  private resolveWidgetHeight(widget: any): string {
    return this.responsiveLayoutService.resolveWidgetHeight(widget);
  }

  ngOnDestroy() {
    this.themeService.clearDashboardOverrides();
    this.responsiveLayoutService.stopChartAutoResize();
    this.subscriptions.unsubscribe();
    this.responsiveLayoutService.setScreenFloating(true);
    this.globalFilterService.clearAllFilters();
    this.globalFilterService.activeFilter = null;
  }
}
