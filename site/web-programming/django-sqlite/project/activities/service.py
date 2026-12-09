"""Pure teaching logic: no HTTP server, database, network or booking writes."""

def remaining_seats(capacity, reserved):
    if type(capacity) is not int or type(reserved) is not int:
        raise ValueError('capacity與reserved必須是整數，不接受布林值')
    if capacity < 0 or reserved < 0 or reserved > capacity:
        raise ValueError('需符合0 <= reserved <= capacity')
    return capacity - reserved


def parse_people(raw):
    if type(raw) is not str:
        raise ValueError('人數參數必須是文字')
    # Deliberately accept only 1–2 ASCII digits, no signs/whitespace/decimals.
    if len(raw) < 1 or len(raw) > 2:
        raise ValueError('人數需為1至99的ASCII數字文字')
    for char in raw:
        if char not in '0123456789':
            raise ValueError('人數需為1至99的ASCII數字文字')
    people = int(raw)
    if people < 1:
        raise ValueError('人數至少1人')
    return people


def dispatch(method, path, raw_people):
    # Inputs are already extracted by a future HTTP adapter; not raw URLs.
    if path != '/activity':
        return {'status': 404, 'body': {'error': '找不到資源'}}
    if method != 'GET':
        return {'status': 405, 'body': {'error': '此模型只接受GET'}}
    try:
        people = parse_people(raw_people)
    except ValueError as error:
        return {'status': 400, 'body': {'error': str(error)}}
    available = remaining_seats(20, 8)
    return {'status': 200, 'body': {
        'title': '週六觀星', 'remaining': available,
        'requested': people, 'fits': people <= available
    }}
