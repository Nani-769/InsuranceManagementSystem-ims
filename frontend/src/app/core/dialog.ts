import { Component, Injectable, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';

interface Ask { message: string; input?: 'text' | 'password'; value: string; done: (v: string | null) => void; }

// Styled replacement for confirm() and prompt(): await dialog.confirm('..') / dialog.prompt('..', 'password')
@Injectable({ providedIn: 'root' })
export class DialogService {
  current = signal<Ask | null>(null);
  confirm(message: string) { return this.open(message).then((v) => v !== null); }
  prompt(message: string, input: 'text' | 'password' = 'text') { return this.open(message, input); }
  private open(message: string, input?: 'text' | 'password') {
    return new Promise<string | null>((resolve) => this.current.set({ message, input, value: '', done: (v) => { this.current.set(null); resolve(v); } }));
  }
}

@Component({ selector: 'app-dialog', standalone: true, imports: [FormsModule, DialogModule, ButtonModule, InputTextModule, PasswordModule], template: `
@if (dialog.current(); as d) {
  <p-dialog [visible]="true" [modal]="true" [closable]="false" [draggable]="false" [style]="{ width: '26rem' }" header="Please confirm" (onHide)="d.done(null)">
    <form (ngSubmit)="d.done(d.input ? d.value : '')">
      <p style="margin-top:0">{{ d.message }}</p>
      @if (d.input === 'password') { <p-password name="v" [(ngModel)]="d.value" [feedback]="false" [toggleMask]="true" styleClass="w-full" inputStyleClass="w-full" [style]="{ width: '100%' }" /> }
      @else if (d.input) { <input pInputText name="v" [(ngModel)]="d.value" style="width:100%" autofocus> }
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">
        <p-button label="Cancel" severity="secondary" [outlined]="true" (onClick)="d.done(null)" />
        <p-button label="OK" type="submit" />
      </div>
    </form>
  </p-dialog>
}` })
export class DialogComponent { constructor(public dialog: DialogService) {} }
