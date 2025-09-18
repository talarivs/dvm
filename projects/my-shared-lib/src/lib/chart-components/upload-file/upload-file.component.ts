import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subscription } from 'rxjs';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-upload-file',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './upload-file.component.html',
  styleUrl: './upload-file.component.scss',
})
export class UploadFileComponent implements OnInit, OnDestroy {
  @Input() data: any;
  @Input() title: string = 'Upload Files';
  @Input() multiple: boolean = true;
  @Input() accept: string = '*/*';
  @Output() filesSelected = new EventEmitter<File[]>();

  shouldRender = false;
  files: File[] = [];
  isDragging = false;

  private filterSub?: Subscription;

  constructor(private globalFilterService: GlobalFilterService) {}

  ngOnInit(): void {
    this.filterSub = this.globalFilterService.filter$.subscribe(filters => {
      this.checkRenderCondition(filters);
    });
    this.checkRenderCondition(this.globalFilterService.getCurrentFilters());
  }

  private checkRenderCondition(filters: any): void {
    const condition = this.data?.renderCondition;
    if (!condition) {
      this.shouldRender = true; // Always render if no condition
      return;
    }

    if (condition.filter && condition.is) {
      const requiredValues = Array.isArray(condition.is) ? condition.is : [condition.is];
      const filterKey = condition.filter;
      const valueFromFilters = filters?.queryParams?.[filterKey] || filters?.requestParams?.[filterKey];

      if (valueFromFilters === undefined) {
        this.shouldRender = false; // Do not render if filter value is not present
        return;
      }

      const currentValues = Array.isArray(valueFromFilters) ? valueFromFilters : [valueFromFilters];
      this.shouldRender = currentValues.some(v => requiredValues.includes(v));
    } else {
      // Render if condition is malformed, but log an error
      console.error("Malformed renderCondition in widget config:", this.data);
      this.shouldRender = true;
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;

    this.addFiles(Array.from(input.files));
    input.value = ''; // reset input for re-upload
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
    if (event.dataTransfer?.files) {
      this.addFiles(Array.from(event.dataTransfer.files));
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
  }

  removeFile(index: number): void {
    this.files.splice(index, 1);
    this.filesSelected.emit(this.files);
  }

  private addFiles(newFiles: File[]): void {
    if (!this.multiple) {
      this.files = [newFiles[0]];
    } else {
      this.files = [...this.files, ...newFiles];
    }
    this.filesSelected.emit(this.files);
  }

  ngOnDestroy(): void {
    this.filterSub?.unsubscribe();
  }
}
