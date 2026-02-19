import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import {
  MatDialogModule,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';

@Component({
  selector: 'lib-file-upload-dialog',
  imports: [MatDialogModule, CommonModule],
  templateUrl: './file-upload-dialog.component.html',
  styleUrl: './file-upload-dialog.component.scss',
})
export class FileUploadDialogComponent {
  selectedFile: File | null = null;
  validationMessage: string | null = null;

  constructor(
    private dialogRef: MatDialogRef<FileUploadDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  onFileSelected(event: any) {
    const file: File = event.target.files[0];

    // Reset messages & selected file
    this.validationMessage = null;
    this.selectedFile = null;

    if (!file) return;

    if (this.data?.excel) {
      const isExcel =
        file.name.toLowerCase().endsWith('.xlsx') ||
        file.type ===
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      const isCsv =
        file.name.toLowerCase().endsWith('.csv') ||
        file.type === 'text/csv' ||
        file.type === 'application/vnd.ms-excel';

      if (!isExcel && !isCsv) {
        this.validationMessage =
          'Invalid file type. Please upload an .xlsx or .csv file.';
        return;
      }
    } else {
      // VALIDATE CSV
      const isCsv =
        file.name.toLowerCase().endsWith('.csv') ||
        file.type === 'text/csv' ||
        file.type === 'application/vnd.ms-excel';

      if (!isCsv) {
        this.validationMessage =
          'Invalid file type. Allowed file types - .csv - (UTF-8,MS-DOS,Macintosh)';
        return;
      }
    }

    this.selectedFile = file; // valid file
  }

  confirmUpload() {
    if (this.selectedFile) {
      this.dialogRef.close(this.selectedFile);
    }
  }

  close() {
    this.dialogRef.close();
  }
}
