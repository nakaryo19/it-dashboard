# Design

## Context

- `lib/articles.ts` の一覧は `publishedAt desc, createdAt desc, id desc`。PostgreSQL の降順では NULL が先頭になる
- `publishedAt` が NULL になるのは主に GitHub Trending（毎回約25件を取得）
- `lib/run-scrape.ts` は URL で upsert する。更新時に `publishedAt` も上書きする
- `npm run build` は `prisma generate` だけで、マイグレーションは適用しない
- `/api/articles` は `publishedAt desc` のみで並べている

## Goals / Non-Goals

**Goals:**
- 「一般」の1ページ目で、公開日時のないソースが他を押し出さない
- ページ送りと件数が、絞り込み後の内容と一致する

**Non-Goals:**
- 古い記事の削除やアーカイブ
- 日数の画面設定、カードへの確認日時の表示
- GitHub 以外のソースの鮮度による除外
- 人気度によるランキング

## Decisions

### 並び順は `COALESCE(公開日時, 最初の確認日時)`

| 案 | 判断 |
| --- | --- |
| `lastSeenAt` 降順 | 不採用。同じ回の記事は同じ日時になり順序が決まらない。フィードが古い項目を返し続けると、古い記事が毎日先頭に戻る |
| `publishedAt desc nulls last` | 不採用。GitHub が末尾に固まり、1ページ目に混ざらない |
| 公開日時、なければ最初の確認日時 | 採用。新しく現れたリポジトリは現れた日の位置に並び、日が経つと下がる |

### 並び替え用の列 `sortAt` を持つ

Prisma の `orderBy` は `COALESCE` を表せない。一覧を `$queryRaw` に書き換えると条件の組み立てが二重になるため、保存時に値を確定させる。

- 作成時: `publishedAt ?? now`
- 更新時: `publishedAt` があるときだけ上書きする。NULL なら変えない

これは issue にない列だが、取得側の数行で済む。並びは `sortAt desc, id desc` とし、`/api/articles` も同じにする。件数が少ないのでインデックスは追加しない。

### 確認日時は取得1回につき1つ

`runScrape` の先頭で `now` を1回だけ作り、`firstSeenAt`（作成時のみ）と `lastSeenAt` に使う。どのソースで確認しても更新する。

### 鮮度の基準は現在時刻ではなく、GitHub Trending の最新の確認日時

GitHub Trending の記事の `max(lastSeenAt)` を1回引き、そこから3日前を境にする。現在時刻を基準にすると、cron や取得が数日止まったときに GitHub の未読記事がすべて消える。記事がなければ条件を付けない。

日数は定数（3）にする。1日1回の取得で、1〜2回の失敗や一時的な圏外では消えない長さ。

条件は「GitHub Trending かつ境より古い かつ 未読 かつ お気に入りでない」を除くもの。一覧と `/api/articles` で `buildWhere` の結果に AND で足す。`buildWhere` 自体は検索でも使うので変えず、検索には適用しない（探している人には古い記事も返す）。

### 移行の初期値

```sql
firstSeenAt = createdAt
lastSeenAt  = updatedAt
sortAt      = COALESCE(publishedAt, createdAt)
```

issue は `createdAt` からの設定を挙げているが、`lastSeenAt` には `updatedAt` を使う。`createdAt` だと、前から Trending に載り続けているリポジトリが次の取得まで一覧から消える。`updatedAt` は取得の upsert で進むため、最後の確認に近い。既読・お気に入りの操作でも進むが、その記事は元々除外されない。

列は `NOT NULL DEFAULT CURRENT_TIMESTAMP` で追加してから `UPDATE` する。旧コードの INSERT もそのまま動く。

## Risks / Trade-offs

- 外れた未読リポジトリは画面の一覧から辿れなくなる → 削除はしないので、条件を外せば戻る。ローカルの検索でも見つかる
- 新しく現れたリポジトリは、取得直後の先頭にまとまる → 1回の取得は約25件で、50件の1ページは占めきらない
- Zenn・Qiita の公開が数日前の記事は、下に並ぶ → 1ページ目に4ソースが出るかを実データで確認する（tasks 3.3）
- Hacker News など別のソースが GitHub の URL を返すと、その記事の確認日時も進む → 影響は1件ずつで、許容する

## Migration Plan

1. 本番のデータを持つ Neon のブランチ（無料枠）にマイグレーションを適用し、件数を確認する
2. 本番 DB に `npx prisma migrate deploy` で適用する（人が実行する）
3. マージして Vercel にデプロイする。次の取得から確認日時が更新される

戻すときはコードを戻すだけでよい。追加した列は旧コードから参照されず、残っても影響しない。適用からデプロイまでに旧コードが作った記事は `sortAt` が作成日時になるが、公開日時のある記事は次の取得で直る。
