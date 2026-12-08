#!/usr/bin/env python3
"""관리자 PIN 해시 생성기.

사용: python3 tools/pin_hash.py 1234
출력된 해시를 data/config.json의 "adminPinHash"에 넣고 커밋하세요.
PIN 값 자체는 코드·문서·커밋 메시지 어디에도 남기지 않습니다.
"""
import hashlib
import sys

if len(sys.argv) != 2:
    print(__doc__)
    sys.exit(2)
pin = sys.argv[1]
print(hashlib.sha256(pin.encode("utf-8")).hexdigest())
