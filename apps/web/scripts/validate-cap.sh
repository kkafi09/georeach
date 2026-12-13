set -eu
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export CAP_XSD="$work/CAP-v1.2.xsd"
curl -fsSL https://docs.oasis-open.org/emergency/cap/v1.2/CAP-v1.2.xsd -o "$CAP_XSD"
echo "b7798ef25868b068c97b268bda02d067c7d4ba9373adc5638bf37105804ee723  $CAP_XSD" | sha256sum -c -
uv pip install --target "$work" lxml==6.2.1
PYTHONPATH="$work" python3 -c '
import sys
from lxml import etree
schema = etree.XMLSchema(etree.parse(sys.argv[1]))
schema.assertValid(etree.parse(sys.stdin.buffer))
' "$CAP_XSD"
