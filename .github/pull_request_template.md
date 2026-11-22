## What changed

## Hardware tested

- Model, chassis, firmware:
- Result:
- Recovery or rollback:

## Checks

- [ ] `python3 -m unittest discover tests`
- [ ] `(cd third_party/cactarium && go test ./...)`
- [ ] `sh -n` on changed shell files
- [ ] `python3 tests/check_docs_links.py`
- [ ] No firmware, images, credentials, or device identifiers in the diff
