# Commit

Author setiap commit adalah pemilik repo, bukan Claude, supaya tercatat di grafik kontribusinya. Jalankan sekali di awal sesi, sebelum commit pertama:

```bash
git config author.name "Ferrel HD"
git config author.email "$(git log -1 --author='Ferrel HD' --format=%ae)"
```

- Kalau email-nya kosong (clone dangkal), jalankan `git fetch --unshallow` lalu ulangi.
- Jangan ubah `user.*` atau `committer.*`; committer dan signing tetap bawaan sesi.
- Claude tetap dicantumkan lewat trailer `Co-Authored-By`.
