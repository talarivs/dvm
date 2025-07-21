import { Component, Input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-button',
  imports: [MatButtonModule],
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss'
})
export class ButtonComponent {
  @Input() data!: any;
  constructor(private globalFilterService: GlobalFilterService
  )
  {
  }
   ngOnInit() {
  }

   onClick(value:string) {
    if (this.data && this.data?.key) {
      this.globalFilterService.updateFilterSelection(
        this.data?.type,
        [value],
        this.data.isQueryParam
      );
    }
  }

}
