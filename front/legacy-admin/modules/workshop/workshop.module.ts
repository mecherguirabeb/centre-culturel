import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WorkshopListComponent } from '../../components/admin/workshop/workshop-list.component';


@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    FormsModule,
    WorkshopListComponent
  ],
  exports: []
})
export class WorkshopModule { }
