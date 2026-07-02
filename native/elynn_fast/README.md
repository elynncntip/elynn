# Elynn Fast Native 1.2

Addon Rust NAPI-RS untuk similarity command. `CommandMatcher` menyimpan indeks command di sisi Rust sehingga daftar command tidak dikirim ulang dari JavaScript pada setiap typo.

## Startup otomatis

Cukup jalankan:

```bash
npm start
```

Startup akan:

1. memeriksa binary `.node` yang sesuai platform;
2. memakai cache build jika source Rust tidak berubah;
3. memasang Rust stable minimal secara lokal jika `cargo` belum tersedia;
4. memasang builder `@napi-rs/cli`;
5. membangun addon release;
6. menjalankan bot dan memuat addon melalui Node-API.

Jika build gagal, bot tetap berjalan memakai matcher JavaScript. Retry build memakai backoff agar restart panel tidak tertahan berulang kali.

## Konfigurasi

Semua pengaturan berada di `settings.js`:

```js
native: {
  mode: 'auto',
  autoInstallRust: true,
  retryMinutes: 360,
  runtimePath: './.elynn-native',
  cargoHome: '',
  rustupHome: '',
  cargoTermColor: 'always'
}
```

Project ini tidak memerlukan file `.env`.

## Command

```bash
npm run native:status
npm run native:rebuild
npm run benchmark:matcher
npm run setup:native-system
```
