import { Injectable } from '@angular/core';
import { ChartFilterHandlerService } from '@shared-lib/shared-services/chart-filter-handler.service';

@Injectable({
  providedIn: 'root',
})
export class CustomChartFilterHandlerService extends ChartFilterHandlerService {
  /**
   * Overrides the updateFilterSelection to pass the value as a string (if it is a string)
   * instead of wrapping it in an array.
   * 'shouldReload' logic is inherited from the parent.
   */
  override updateFilterSelection(data: any, name: string | any[]): void {
    if (!data?.filterKey) return;

    console.log(
      '[CustomChartFilterHandler] updateFilterSelection called via Custom Service override!',
    );

    // Support both spellings: filterListener and filterListner
    const listener = data?.filterListener || data?.filterListner;

    // CUSTOM CHANGE: Pass 'name' directly without ensuring it is an array.
    // The CustomGlobalFilterService will handle the non-array value.
    this.globalFilterService.updateFilterSelection(
      data.filterKey,
      name as any, // Cast to any to match signature (or update signature compatibility)
      false,
      data.widgetId,
      true,
      listener,
    );
  }
}
