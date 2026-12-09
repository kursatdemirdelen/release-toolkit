---
name: ship-dev
description: Değişiklikleri doğrula, tek commit at ve dev dalına pushla.
disable-model-invocation: true
argument-hint: "[commit için not, ör. 'ayrı commit: logo uyarısı']"
---

Kullanıcı bu komutu yazarak commit ve push iznini vermiş olur. Ek not: $ARGUMENTS

`release-toolkit.config.json` dosyasını oku: `git.devBranch` (varsayılan `dev`, burada `DEV`), `verify` (çalıştırılacak komutlar) ve `git.commitRules` (commit mesajı için ek kurallar; dil, önek ya da imza satırı gibi konuları kapsayabilir, harfiyen uygula).

1. **Dal.** `git branch --show-current` çıktısı `DEV` olmalı. Başka dalda isen dur ve sor: büyük iş PR ile gider.
   Bitti sayılır: dal `DEV`.

2. **Kapsam.** `git status --short` ve `git diff --stat` ile commit'e girecek dosyaları listele. Gizli dosyalar (`.env*`, kimlik bilgileri, token'lar) ve işle ilgisiz dosyalar dışarıda kalır; şüpheli dosya varsa sor.
   Bitti sayılır: commit'e girecek her dosya bilinçli seçildi.

3. **Doğrulama.** `verify` içindeki komutları çalıştır; kullanıcı istemediyse üretim derlemesini (build) atla (varsayılan: type-check, lint, test). Biri kırmızıysa dur: hatayı göster, commit atma, düzeltme öner.
   Bitti sayılır: hepsi yeşil ve çıktılarının son satırları elinde.

4. **Commit.** Tek iş için tek commit; not "ayrı commit" diyorsa işlere göre böl. Mesaj: kısa emir kipinde başlık, gerekirse altında `- ` maddeleri, ayrıca `git.commitRules` ne istiyorsa. Yazar yalnızca yapılandırılmış git kullanıcısıdır.
   Bitti sayılır: `git log --oneline -1` yeni commit'i gösteriyor, `git status --short` boş (bilerek dışarıda bırakılanlar hariç).

5. **Push.** `git fetch -q origin`, sonra `git rev-list --left-right --count origin/DEV...DEV`. Sol sayı 0'dan büyükse (uzakta yeni commit var) dur ve sor. Değilse `git push origin DEV`.
   Bitti sayılır: çıktıda `xxxxxxx..yyyyyyy  DEV -> DEV` satırı var.

6. **Rapor.** Commit hash'i ve başlığı, push aralığı, doğrulama komutlarının sonucu (geçen test sayısı dahil), dışarıda bırakılan dosyalar. Push CI'ı tetikleyebilir; sonucunu bilmiyorsan bilmediğini söyle.
