#!/usr/bin/env bash
# Imprime a próxima tag pelos commits desde a última; nada se não houver o que publicar.
# Uso: next-tag.sh            (no repositório, com as tags baixadas)
#      next-tag.sh --test     (autoteste)
set -euo pipefail

# $1 = última tag, stdin = mensagens dos commits; "* " é o prefixo do squash do GitHub
next() {
    local log major minor patch
    log=$(cat)
    IFS=. read -r major minor patch <<<"${1#v}"
    if grep -qE '^(\* )?[a-z]+(\([^)]*\))?!:|^BREAKING[ -]CHANGE:' <<<"$log"; then
        echo "v$((major + 1)).0.0"
    elif grep -qE '^(\* )?feat(\([^)]*\))?:' <<<"$log"; then
        echo "v$major.$((minor + 1)).0"
    elif grep -qE '^(\* )?(fix|perf|refactor)(\([^)]*\))?:' <<<"$log"; then
        echo "v$major.$minor.$((patch + 1))"
    fi
}

if [[ ${1:-} == --test ]]; then
    check() {
        local got
        got=$(next v1.2.3 <<<"$1")
        [[ $got == "$2" ]] || { echo "falhou: '$1' deu '$got', esperado '$2'" >&2; exit 1; }
    }
    check "fix(full): x" v1.2.4
    check "feat: x" v1.3.0
    check $'fix: a\nfeat(full): b' v1.3.0
    check $'Merge pull request #1\n\n* feat(full): x' v1.3.0
    check "feat(full)!: x" v2.0.0
    check $'fix: x\n\nBREAKING CHANGE: y' v2.0.0
    check $'docs: x\nchore: y\nci: z' ""
    echo ok
    exit
fi

last=$(git tag --merged HEAD --list 'v*' --sort=-v:refname | head -n1)
git log --format=%B "${last:+$last..}HEAD" | next "${last:-v0.0.0}"
