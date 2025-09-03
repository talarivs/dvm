import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ColumnMode, NgxDatatableModule } from '@swimlane/ngx-datatable';
import { ConfigService } from '../../shared-services/config.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'lib-popup-table',
  imports: [CommonModule,
    NgxDatatableModule,
    MatDialogModule,
    CommonModule,
    MatProgressSpinnerModule,
    MatIconModule],
  templateUrl: './popup-table.component.html',
  styleUrl: './popup-table.component.scss'
})
export class PopupTableComponent {
  grandTotal: number = 0;
  columnMode: ColumnMode = ColumnMode.standard;
  rows: any;
  private unSubscribe$: Subject<void> = new Subject();

  constructor(@Inject(MAT_DIALOG_DATA) public data: any, private configService: ConfigService) {
    this.configService.getApi(this.data.apiUrl, this.data.filter, this.data.functionName)
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe({
        next: (res) => {
          this.rows = res;
        },
        error: (err) => {
        }
      });
    this.rows =
      [{
        "records": [
          {
            "total_cost": "31600.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "QST30 valve failure caused by incorrect crosshead adjustment, this request is Proactive inspection for NHL which long term storage in OEM plant"
          },
          {
            "total_cost": "1284.03",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": null
          },
          {
            "total_cost": "18960.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "JR691-34462 working for this issue, New parts release on TSB210149. this request is for Long storage units from NHL units"
          },
          {
            "total_cost": "15800.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "300 nos of Mining application with QST30 engine in field \n"
          },
          {
            "total_cost": "2330.50",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Dyco China imported belt high failure rates, local belt validated and proto validation completed on field vehicles. To be horizontally deployed in all 300 mining application fitted with QST 30 engine\nBelt shredding/chip off failure mode"
          },
          {
            "total_cost": "15252.70",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Cylinder head"
          },
          {
            "total_cost": "19964.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Oil pump suction pipe bracket detached - low oil pressure"
          },
          {
            "total_cost": "15000.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Upgrade of Lift pumps"
          },
          {
            "total_cost": "12357.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Cyl head Valve progressive damage"
          },
          {
            "total_cost": "522.82",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": null
          },
          {
            "total_cost": "18738.99",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "CRANKSHAFT- FORGING- CORROSION, RUST, SCALE"
          },
          {
            "total_cost": "1245.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Wiring harness"
          },
          {
            "total_cost": "45035.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "LTA Water pump - multiple ESNs (14x)"
          },
          {
            "total_cost": "11000.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Rod bearing"
          },
          {
            "total_cost": "2709.64",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "SPECIAL INTERMITTENT PROBLEM"
          },
          {
            "total_cost": "3386.36",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "SPECIAL INTERMITTENT PROBLEM"
          },
          {
            "total_cost": "2696.52",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "PRELUB MTR STARTING MOTOR"
          },
          {
            "total_cost": "490.50",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "FUEL FLTR SPIN-ON FLTR"
          },
          {
            "total_cost": "384.04",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "FUEL FLTR HEAD"
          },
          {
            "total_cost": "1382.02",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "ECM ELECT.CONTROL MODULE"
          },
          {
            "total_cost": "24223.02",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "CYL HEAD CASTING"
          },
          {
            "total_cost": "6000.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Wiring Harness"
          },
          {
            "total_cost": "9654.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Upfitted the LB main engine wiring harness on Wirtgen Machine S/N 0922.0002 to the latest design ref TSB210129 to address ongoing fault code issues. "
          },
          {
            "total_cost": "35357.72",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": null
          },
          {
            "total_cost": "37640.25",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Cylinder head - leaks oil"
          },
          {
            "total_cost": "12337.57",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "FUEL PUMP - ASSEMBLY"
          },
          {
            "total_cost": "27600.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "PISTON RNG - TOP COMPRESSION RING"
          },
          {
            "total_cost": "39000.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Piston Ring Grooves - high oil consumption"
          },
          {
            "total_cost": "2487.44",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "F-TRAN PMP-HOUSING-CLOGGED"
          },
          {
            "total_cost": "14585.62",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Problem/Issue: LIEBHERR T236 FLEET ERZBERG / POLICY SUPPORT AGGREED BY GRAHAM RUDD RELATED TO PROGRESSIVE DAMAGE OF FUEL INJECTION PUMP FAILURE CAUSING RIGHT BANK OVERHEATING, PROAKTIVE EXCHANGE OF FUEL SHUTOFF VALVE HARDWARE TO AVOID EXTERNAL FUEL LEAKS EARLY LIFE FAILURES (CHANGE INTERVAL 2000hrs.), FUEL TRASFER PUMP CONVERSION FROM 12V TO 24V DESIGN, ALTERNATOR AND DAMPER GUARD EARLZ LIFE FAILURE."
          },
          {
            "total_cost": "12236.89",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "FUEL SHUTOFF VALVE PROACTIVE EXCHANGE EVERY 2000 HRS TO AVOID EARLY LIFE FUEL LEAKS, FUEL TRANSFER PUMP CONVERSION FROM 12V TO 24V DESIGN, ALTERNATOR AND DAMPER GUARD EARLY LIFE FAILURE, EXHAUST MANIFOLD GASKETS LEAKS, ROCKER LEVER HOUSING GAKSETS LEAKS, TURBOCHARGER EXHAUST LEAKS,  MEASURE CRANKCASE PRESSURE (BLOWBY) TO GET INDICATION OF ENGINE CONDITION."
          },
          {
            "total_cost": "7002.02",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "Low Hour Replacement Harness failure"
          },
          {
            "total_cost": "9071.67",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "FUEL SHUTOFF VALVE PROACTIVE EXCHANGE EVERY 2000 HRS TO AVOID EARLY LIFE FUEL LEAKS, FUEL TRANSFER PUMP CONVERSION FROM 12V TO 24V DESIGN, ALTERNATOR AND DAMPER GUARD EARLY LIFE FAILURE, EXHAUST MANIFOLD GASKETS LEAKS, ROCKER LEVER HOUSING GAKSETS LEAKS, TURBOCHARGER EXHAUST LEAKS,  MEASURE CRANKCASE PRESSURE (BLOWBY) TO GET INDICATION OF ENGINE CONDITION."
          },
          {
            "total_cost": "13077.35",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "FUEL SHUTOFF VALVE PROACTIVE EXCHANGE EVERY 2000 HRS TO AVOID EARLY LIFE FUEL LEAKS, FUEL TRANSFER PUMP CONVERSION FROM 12V TO 24V DESIGN, ALTERNATOR AND DAMPER GUARD EARLY LIFE FAILURE , TURBOCHARGER EXHAUST LEAK LB,  LUBE OIL FILTER HEAD ADAPTER AND O RING CHANGE"
          },
          {
            "total_cost": "30346.46",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "LIEBHERR T236 FLEET VA ERZBERG - POLICY SUPPORT FROM GRAHAM RUDD EXHAUST MANIFOLD GASKETAND TURBOCHARGER EXHAUST LEAKS, ROCKER LEVER HOUSING GASKET LEAK R4, LB FUEL PUMP INTERNALDAMAGE AND FC173, FUEL SHUTOFF VALVE PROACTIVE EXCHANGE EVERY 2000 HRS TO AVOID EARLY LIFEFUEL LEAKS, FUEL TRANSFER PUMP CONVERSION FROM 12V TO 24V DESIGN, ALTERNATOR GUARD EARLYLIFE FAILURE, REPLACEMENT 4x OIL FILTER HEAD ADAPTERS"
          },
          {
            "total_cost": "39491.32",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "LIEBHERR T236 FLEET VA ERZBERG - POLICY SUPPORT FROM GRAHAM RUDD TURBO EXAUST LEAK LB - SHIM\nKIT INSTALLED, FUEL SHUTOFF VALVE PROACTIVE EXCHANGE EVERY 2000 HRS TO AVOID EARLY LIFE FUEL\nLEAKS, FUEL TRANSFER PUMP CONVERSION, FROM 12V TO 24V DESIGN, ALTERNATOR AND DAMPER GUARD\nEARLY LIFE FAILURE, TURBOCHARGER EXHAUST LEAK BEARING HOUSING NOT REUSEABLE, RB FUEL PUMP\nEARLY LIFE FAILURE, OIL FILTER ADAPTER AND O-RING CHANGE,"
          },
          {
            "total_cost": "522.82",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": null
          },
          {
            "total_cost": "1213.00",
            "final_em": "QST30",
            "savings": null,
            "cleaned_vertical": "MINING",
            "title": "CHECK ENGINE LIGHT - Harness"
          }
        ],
        "grand_total": 541986.27
      }]
  }
  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
  }
}
