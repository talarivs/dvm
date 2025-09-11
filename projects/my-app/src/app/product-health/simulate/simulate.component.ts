import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';

import { trigger, state, style, transition, animate } from '@angular/animations';
import { take } from 'rxjs';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { BubbleComponent } from '../components/bubble/bubble.component';
import { DrilldownComponent } from '../components/drilldown/drilldown.component';
import { SortUtilService } from '../components/sort-util.service';
import { ConfigService } from '../services/config.service';

@Component({
  selector: 'app-simulate',
  imports: [
    BubbleComponent,
    DrilldownComponent,
    MatFormFieldModule,
    MatSelectModule,
    CommonModule,
    MatIconModule,
    FormsModule,
    NgxMatSelectSearchModule
  ],
  templateUrl: './simulate.component.html',
  styleUrl: './simulate.component.scss',
  animations: [
    trigger('drilldownAnim', [
      state(
        'hidden',
        style({
          opacity: 0,
          transform: 'translateX(20px)',
          display: 'none',
        })
      ),
      state(
        'visible',
        style({
          opacity: 1,
          transform: 'translateX(0)',
          display: 'block',
        })
      ),
      transition('hidden => visible', [
        style({ display: 'block' }),
        animate('300ms ease-out'),
      ]),
      transition('visible => hidden', [
        animate(
          '200ms ease-in',
          style({
            opacity: 0,
            transform: 'translateX(20px)',
          })
        ),
      ]),
    ]),
  ],
})
export class SimulateComponent {
  filteredEngines = [];
  constructor(private cdr: ChangeDetectorRef, private service: ConfigService, private sortUtil: SortUtilService) { }
  market = [];
  engine: any = [];
  selectedMarket: any = [];
  selectedEngine: any = [];
  simulatebtn = false;
  showDrilldown = true;

  @ViewChild('childRef') childComponent!: BubbleComponent;


  ngOnInit() {
    this.service.getMarketSeg().subscribe((data: any) => {
      this.market = data.responseData[0].segments;;
      this.selectedMarket = this.market[0];
      this.getEngine();
    });
  }
  getEngine() {
    this.service.getEngineModel([this.selectedMarket]).subscribe((engineModel: any) => {
      engineModel = engineModel.responseData[0].engineModels;
      this.engine = this.sortUtil.sortByFirstNumber(engineModel);
      this.filteredEngines = this.engine;
      if (!this.selectedEngine || !engineModel.includes(this.selectedEngine)) {
        this.selectedEngine = engineModel[0];
      }
      this.childComponent.getChartData([this.selectedMarket]);
      this.childComponent.setDrilldown(this.selectedEngine + " " + this.selectedMarket)
      this.cdr.detectChanges();
    });
  }
  resetSelection() {
    this.getEngine();
  }

  onEngineChange() {
    this.childComponent.handleSelection(this.selectedEngine);
    this.childComponent.setDrilldown(this.selectedEngine + " " + this.selectedMarket)
    this.cdr.detectChanges();
  }

  filterEngineSelection(text: string) {
    this.filteredEngines = this.engine.filter((item: any) => {
      return item.trim().toLowerCase().indexOf(text.trim().toLowerCase()) != -1;
    });
  }

  onBubbleClick() {
    this.simulatebtn = true;
    this.showDrilldown = true;
    this.cdr.detectChanges();
  }

  closeDrilldown() {
    this.simulatebtn = false;
    this.showDrilldown = false;
    this.cdr.detectChanges();
  }
  simulate() {
    this.service.simulatedData$.pipe(take(1)).subscribe((data: any) => {
      if (data) {
        const scoreTree = this.applySimulatedScores(data);
        this.cdr.detectChanges();
        this.childComponent.setSimulatedData(scoreTree, data);
      }
    })
  }

  applySimulatedScores(tree: any[]): any[] {
    return tree.map(node => {
      const newNode: any = {
        ...node,
        score: node.simulatedScore !== undefined ? +node.simulatedScore : node.score
      };
      delete newNode.simulatedScore;

      if (node.children?.length) {
        newNode.children = this.applySimulatedScores(node.children);
      }

      return newNode;
    });
  }

}

