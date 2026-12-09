---
name: sync-branches
description: GitHub'da PR birleşince yerel main ve dev'i origin'e hizala, birleşmiş yerel dalları temizle.
disable-model-invocation: true
argument-hint: "[PR numarası, isteğe bağlı]"
---

Kullanıcı PR'ı GitHub'da birleştirdi. PR: $ARGUMENTS

`release-toolkit.config.json` içinden `git.devBranch` (varsayılan `dev`) ve `git.mainBranch` (varsayılan `main`) değerlerini oku; aşağıda `DEV` ve `MAIN` denir.

1. **Temiz çalışma ağacı.** `git status --short` boş olmalı. Değilse dur: değişiklikleri listele ve ne yapılacağını sor (commit, stash ya da bekle).
   Bitti sayılır: ağaç temiz.

2. **PR durumu** (numara verildiyse). `gh pr view <no> --json state,baseRefName,mergedAt`. `state` MERGED değilse dur ve söyle.

3. **MAIN.** `git fetch origin --prune -q`, `git checkout -q MAIN`, `git pull -q --ff-only origin MAIN`.
   Bitti sayılır: `git rev-parse MAIN origin/MAIN` iki aynı hash veriyor.

4. **DEV.** `git checkout -q DEV`, `git pull -q --ff-only origin DEV`, sonra `git merge --ff-only origin/MAIN`:
   - İleri sarma başarılı ve DEV değiştiyse `git push origin DEV` (DEV, MAIN'deki merge commit'ini de taşır).
   - "Not possible to fast-forward" ise DEV'de MAIN'de olmayan commit'ler var: dur, `git log --oneline origin/MAIN..DEV` göster ve nasıl birleştirileceğini sor.
   Bitti sayılır: `git merge-base --is-ancestor origin/MAIN DEV` başarılı ve `DEV` ile `origin/DEV` aynı hash.

5. **Yerel dal temizliği.** `git branch --merged MAIN` ve `git branch -vv` içindeki `: gone]` dallarını topla (MAIN ve DEV hariç). Her birini `git branch -d` ile sil. `-d` reddederse (squash ile birleşmiş dal) o dalı silmeden listele ve sor.
   Bitti sayılır: kalan her yerel dalın nedeni biliniyor.

6. **Rapor.** Son hal DEV dalında. İki dalın son commit'leri, silinen dallar, sorulması gerekenler. Uzak dal silme ve etiket atma bu komutun işi değil; gerekiyorsa öner.
