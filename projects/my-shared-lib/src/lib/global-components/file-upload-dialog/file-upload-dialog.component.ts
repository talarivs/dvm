import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'lib-file-upload-dialog',
  imports: [MatDialogModule, CommonModule],
  templateUrl: './file-upload-dialog.component.html',
  styleUrl: './file-upload-dialog.component.scss'
})
export class FileUploadDialogComponent {
  selectedFile: File | null = null;
  validationMessage: string | null = null;

  constructor(private dialogRef: MatDialogRef<FileUploadDialogComponent>) {}

  onFileSelected(event: any) {
    const file: File = event.target.files[0];

    // Reset messages & selected file
    this.validationMessage = null;
    this.selectedFile = null;

    if (!file) return;

    // VALIDATE CSV
    const isCsv =
      file.name.toLowerCase().endsWith('.csv') ||
      file.type === 'text/csv' ||
      file.type === 'application/vnd.ms-excel';

    if (!isCsv) {
      this.validationMessage = 'Invalid file type. Allowed file types - .csv - (UTF-8,MS-DOS,Macintosh)';
      return;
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
