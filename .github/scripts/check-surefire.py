"""Fail CI if Maven skipped tests or produced no results."""
import sys
import xml.etree.ElementTree as ET
from pathlib import Path


def main(report_directory):
    reports = sorted(Path(report_directory).glob("TEST-*.xml"))
    if not reports:
        print("No Surefire XML reports", file=sys.stderr)
        return 1
    total = skipped = 0
    for report in reports:
        suite = ET.parse(report).getroot()
        total += int(suite.attrib["tests"])
        count = int(suite.attrib["skipped"])
        skipped += count
        if count:
            print(f"{suite.attrib['name']}: {count} skipped", file=sys.stderr)
    print(f"Surefire: tests={total}, skipped={skipped}")
    return int(not total or skipped != 0)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
