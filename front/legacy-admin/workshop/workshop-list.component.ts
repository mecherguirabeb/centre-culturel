import { Component, OnInit, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Workshop } from '../../../models/workshop.model';

@Component({
  selector: 'app-workshop-list',
  templateUrl: './workshop-list.component.html',
  styleUrls: ['./workshop-list.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class WorkshopListComponent implements OnInit {
  @Input() workshops: Workshop[] = [];
  @Output() add = new EventEmitter<Workshop>();
  @Output() update = new EventEmitter<{id: number, workshop: Workshop}>();
  @Output() delete = new EventEmitter<number>();

  showAddForm = false;
  editingWorkshop: Workshop | null = null;

  constructor() { }

  ngOnInit() {
  }

  onAdd() {
    this.showAddForm = true;
    this.editingWorkshop = null;
  }

  onEdit(workshop: Workshop) {
    this.showAddForm = true;
    this.editingWorkshop = {...workshop};
  }

  onSave(workshop: Workshop) {
    if (this.editingWorkshop) {
      this.update.emit({id: Number(this.editingWorkshop!.id), workshop});
    } else {
      this.add.emit(workshop);
    }
    this.showAddForm = false;
    this.editingWorkshop = null;
  }

  onCancel() {
    this.showAddForm = false;
    this.editingWorkshop = null;
  }

  onDeleteClick(id: number) {
    this.delete.emit(id);
  }
}
