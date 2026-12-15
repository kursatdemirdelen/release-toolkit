---
name: release
description: Sürüm çıkar. "prepare" dev dalında sürümü hazırlayıp dev→main PR'ını açar; "publish" PR birleştikten sonra etiketi ve GitHub Release'i oluşturur.
disable-model-invocation: true
argument-hint: "[X.Y.Z] [prepare|publish]"
---

Argümanlar: $ARGUMENTS. Aşama verilmediyse `prepare`.

Önce repo kökündeki `release-toolkit.config.json` dosyasını oku (eksik anahtarlar aşağıdaki varsayılanlara düşer) ve bu değerleri her yerde kullan:

| Anahtar | Varsayılan | Kullanım |
|---|---|---|
| `git.devBranch` / `git.mainBranch` | `dev` / `main` | Kaynak ve hedef dal |
| `git.tagFormat` | `v{version}` | Etiket adı |
| `git.mergeStrategy` | `merge-commit` | Sürüm PR'ının birleştirme biçimi |
| `git.commitRules` | `[]` | Ek commit mesajı kuralları, harfiyen uygula |
| `compat.enabled`, `compat.repo`, `compat.doc` | `false`, `""`, `docs/versions.md` | Başka bir repoyla isteğe bağlı uyum adımı |
| `verify` | type-check, lint, test, build | Geçmesi gereken komutlar |
| `releases.dir`, `releases.outDir` | `docs/releases`, `.release-toolkit` | Sürüm notu içeriği ve PDF çıktısı |

Aşağıda geliştirme dalına `DEV`, ana dala `MAIN` denir.

## prepare

1. **Başlangıç.** `git status --short` boş, dal `DEV` ve `git fetch -q origin --tags` sonrası `origin/DEV` ile aynı. Değilse dur ve sor.

2. **Kapsam.** `git log --oneline --no-merges origin/MAIN..origin/DEV`. Commit'leri kullanıcıya görünen değişikliklere göre grupla (yeni, iyileştirme, düzeltme; iç düzenlemeler tek satır).
   Bitti sayılır: her commit bir gruba girdi ya da bilerek dışarıda bırakıldı.

3. **Sürüm numarası.** Verilmediyse öner: yeni özellik varsa MINOR, yalnızca düzeltme varsa PATCH (`git describe --tags --abbrev=0 origin/MAIN` son sürümü verir). Kullanıcı onaylamadan devam etme.

4. **Uyum** (yalnızca `compat.enabled` true ise). `compat.doc` içinde diğer repoya bağlı işlerin bölümlerini oku. `gh release list -R <compat.repo> --limit 5` ile gereken sürümün yayınlandığını doğrula. Yayınlanmamışsa dur ve sürümün çıkamayacağını söyle.
   Bitti sayılır: her bağımlılık için "X sürümünde yayınlandı" ya da "kullanıcı onayladı" yazılı.

5. **Doğrulama.** `verify` içindeki her komutu çalıştır. Biri kırmızıysa dur.

6. **Sürüm notu PDF'i.** İçeriği `<releases.dir>/X.Y.Z.json` olarak yaz (şema: toolkit'in `docs/content-schema.md` dosyası, örnek: `examples/tr/releases/1.2.0.json`): kullanıcı diliyle, ekran adları ve faydalarla; teknik terim ve commit dili yok, bilinen eksikler öne çıkmaz. `npx @kursatdemirdelen/release-toolkit pdf X.Y.Z --locale tr` çalıştır, PDF'i sayfa sayfa görsel kontrol et (taşma, kesik içerik) ve kullanıcıya dosya olarak gönder. Kullanıcı onaylamadan devam etme.
   Bitti sayılır: PDF üretildi, gönderildi, onaylandı; JSON hazırlık commit'ine girer.

7. **Hazırlık commit'i.** `npm version X.Y.Z --no-git-tag-version` (package.json ve lock dosyası), içerik JSON'u ve uyum adımı açıksa `compat.doc` güncellemesi. Farkı göster, onay al, `Sürüm X.Y.Z hazırlığı` mesajıyla (`git.commitRules` uygulanarak) commit et ve `git push origin DEV`.

8. **PR.** Sürüm notlarını yaz (başlık, varsa "<diğer repo> ≥ X.Y gerekir" satırı, Yeni / İyileştirme / Düzeltme maddeleri). Kullanıcıya göster; onaydan sonra `gh pr create --base MAIN --head DEV --title "Sürüm <etiket>" --body-file <notlar>`.
   Bitti sayılır: PR bağlantısı elinde. Kullanıcıya söyle: PR'ı `git.mergeStrategy` ile birleştir, sonra `/release X.Y.Z publish`.

## publish

1. `gh pr list --base MAIN --head DEV --state merged --limit 1` ve `git fetch -q origin --tags`. Sürüm PR'ı birleşmemişse dur.
2. `origin/MAIN` ucuna, `git.tagFormat` ile adlandırılmış açıklamalı etiket: `git tag -a <etiket> origin/MAIN -m "Sürüm X.Y.Z"`. Etiket varsa dur. Onay al, sonra `git push origin <etiket>`.
3. Sürüm metnini PDF ile aynı JSON'dan `npx @kursatdemirdelen/release-toolkit notes X.Y.Z --out <dosya>` ile üret, sonra `gh release create <etiket> --verify-tag --title <etiket> --notes-file <dosya>`.
4. `/sync-branches` adımlarını uygula (MAIN ve DEV hizalı).
5. **Rapor.** Etiket, Release bağlantısı, gereken diğer repo sürümü (varsa). Yayına alma (deploy) bu komutun işi değil; kullanıcıya hatırlat.
