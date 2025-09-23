import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ConfirmationDialogService } from '../../shared-services/confirmation-dialog.service';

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
  currentFilters: any = {};

  private filterSub?: Subscription;

  constructor(private globalFilterService: GlobalFilterService, private http: HttpClient, private dialogService: ConfirmationDialogService, private snackBar: MatSnackBar) { }

  ngOnInit(): void {
    this.filterSub = this.globalFilterService.filter$.subscribe(filters => {
      this.currentFilters = filters;
      this.checkRenderCondition(filters);
    });
    this.currentFilters = this.globalFilterService.getCurrentFilters();
    this.checkRenderCondition(this.currentFilters);
  }

  private checkRenderCondition(filters: any): void {
    const condition = this.data?.renderCondition;
    if (!condition) {
      this.shouldRender = true;
      return;
    }
    if (condition.filter && condition.is) {
      const requiredValues = Array.isArray(condition.is) ? condition.is : [condition.is];
      const filterKey = condition.filter;
      const valueFromFilters = filters?.queryParams?.[filterKey] || filters?.requestParams?.[filterKey];
      if (valueFromFilters === undefined) {
        this.shouldRender = false;
        return;
      }
      const currentValues = Array.isArray(valueFromFilters) ? valueFromFilters : [valueFromFilters];
      this.shouldRender = currentValues.some(v => requiredValues.includes(v));
    } else {
      console.error("Malformed renderCondition:", this.data);
      this.shouldRender = true;
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;
    this.addFiles(Array.from(input.files));
    input.value = '';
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

  isActionVisible(action: any): boolean {
    const condition = action.showOn;
    if (!condition || !condition.filter || !condition.is) {
      return true;
    }
    const requiredValues = Array.isArray(condition.is) ? condition.is : [condition.is];
    const filterKey = condition.filter;
    const valueFromFilters = this.currentFilters?.queryParams?.[filterKey] || this.currentFilters?.requestParams?.[filterKey];
    if (valueFromFilters === undefined) {
      return false;
    }
    const currentValues = Array.isArray(valueFromFilters) ? valueFromFilters : [valueFromFilters];
    return currentValues.some(v => requiredValues.includes(v));
  }

  // handleAction(action: any): void {
  //   const performAction = () => {
  //     if (action.apiUrl) {
  //       if (this.files.length === 0) {
  //         console.warn('No files selected to upload.');
  //         return;
  //       }
  //       const formData = new FormData();
  //       this.files.forEach(file => {
  //         formData.append('files', file, file.name);
  //       });

  //       // SEND QUERY PARAM IN UPLOAD API ONLY
  //       // let options = {};
  //       // if (action.label === 'Upload') {
  //       //     const queryParams = this.currentFilters.queryParams;
  //       //     if (queryParams) {
  //       //         const httpParams = new HttpParams({ fromObject: queryParams });
  //       //         options = { params: httpParams };
  //       //     }
  //       // }

  //       // SEND QUERY PARAM IN ALL APIS
  //       let options = {};
  //       const queryParams = this.currentFilters.queryParams;
  //       if (queryParams) {
  //           const httpParams = new HttpParams({ fromObject: queryParams });
  //           options = { params: httpParams };
  //       }
        

  //       console.log(`Performing action: ${action.label}, uploading to ${action.apiUrl}`);
  //       this.http.post(action.apiUrl, formData, options).subscribe({
  //         next: (res) => {
  //           console.log('Upload successful', res);
  //           this.snackBar.open('Upload successful!', 'Close', { duration: 3000 });
  //         },
  //         error: (err) => {
  //           console.error('Upload failed', err);
  //           const errorMessage = err?.error?.message || err?.message || 'An unknown error occurred.';
  //           this.snackBar.open(`Upload failed: ${errorMessage}`, 'Close', {
  //             duration: 5000
  //           });
  //         }
  //       });
  //     } else if (action.label === 'Cancel') {
  //       console.log('Cancel action clicked');
  //       this.files = [];
  //     }
  //   };

  //   if (action.confirmation) {
  //     this.dialogService.open(action.confirmation).subscribe(confirmed => {
  //       if (confirmed) {
  //         performAction();
  //       } else {
  //         console.log('Action was cancelled by user.');
  //       }
  //     });
  //   } else {
  //     performAction();
  //   }
  // }


  handleAction(action: any): void {
  const performAction = () => {
    if (!action.apiUrl) {
      // Handle Cancel explicitly: nothing is sent
      if (action.label === 'Cancel') {
        console.log('Cancel action clicked → no API call, no params.');
        this.files = [];
      }
      return;
    }

    let options: any = {};
    const queryParams = this.currentFilters.queryParams;
    if (queryParams) {
      const httpParams = new HttpParams({ fromObject: queryParams });
      options = { params: httpParams };
    }

    if (action.label === 'Submit') {
      console.log(`Performing action: ${action.label}, calling ${action.apiUrl} with ONLY query params`);
      this.http.post(action.apiUrl, {}, options).subscribe({
        next: (res) => {
          console.log('Submit successful', res);
          this.snackBar.open('Submit successful!', 'Close', { duration: 3000 });
        },
        error: (err) => {
          console.error('Submit failed', err);
          const errorMessage = err?.error?.message || err?.message || 'An unknown error occurred.';
          this.snackBar.open(`Submit failed: ${errorMessage}`, 'Close', { duration: 5000 });
        }
      });
      return; // 🚨 Stop here
    }

   
    if (action.label === 'Upload') {
      if (this.files.length === 0) {
        console.warn('No files selected to upload.');
        return;
      }

      const formData = new FormData();
      this.files.forEach(file => {
        formData.append('files', file, file.name);
      });

      console.log(`Performing action: ${action.label}, uploading to ${action.apiUrl}`);
      this.http.post(action.apiUrl, formData, options).subscribe({
        next: (res) => {
          console.log('Upload successful', res);
          this.snackBar.open('Upload successful!', 'Close', { duration: 3000 });
        },
        error: (err) => {
          console.error('Upload failed', err);
          const errorMessage = err?.error?.message || err?.message || 'An unknown error occurred.';
          this.snackBar.open(`Upload failed: ${errorMessage}`, 'Close', { duration: 5000 });
        }
      });
    }
  };

  //  Handle confirmation dialog (if present)
  if (action.confirmation) {
    this.dialogService.open(action.confirmation).subscribe(confirmed => {
      if (confirmed) performAction();
      else console.log('Action cancelled by user.');
    });
  } else {
    performAction();
  }
}


  ngOnDestroy(): void {
    this.filterSub?.unsubscribe();
  }
}

