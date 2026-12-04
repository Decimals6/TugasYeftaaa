import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TempatserviceService } from '../tempatservice.service';

@Component({
  selector: 'app-mina',
  templateUrl: './mina.page.html',
  styleUrls: ['./mina.page.scss'],
  standalone: false,
})
export class MinaPage {
  tempats: any[] = [];
  tanggalList: number[] = [8, 9, 10, 11, 12, 13, 14];

  selectedTanggal: number | null = null;

  constructor(
    private tempatService: TempatserviceService,
    private router: Router
  ) { }

  async ionViewWillEnter() {
    const data = await this.tempatService.initData('haji');
    const minaLoc = data.find((t: any) =>
      Number(t.id) === 4 || (t.name || t.nama || '').toLowerCase().includes('mina')
    );
    this.tempats = minaLoc?.list ?? [];
  }

  goToDetail(id: any) {
    this.router.navigate(['/minadetail', id]);
  }

  async reset() {
    await this.tempatService.resetAllMinaStatus();
    const data = await this.tempatService.initData('haji', true);
    const minaLoc = data.find((t: any) =>
      Number(t.id) === 4 || (t.name || t.nama || '').toLowerCase().includes('mina')
    );
    this.tempats = minaLoc?.list ?? [];
  }

  onTanggalChange(event: any) {
    console.log('Tanggal dipilih:', this.selectedTanggal);
    // Lanjutkan aksi sesuai kebutuhanmu di sini
  }

  isOpenOnSelectedDate(openValue: number | number[]): boolean {
    if (!this.selectedTanggal) return false;

    // Kalau openValue adalah array
    if (Array.isArray(openValue)) {
      return openValue.includes(this.selectedTanggal);
    }

    // Kalau openValue hanya angka
    return openValue === this.selectedTanggal;
  }

}
