from service import remaining_seats, parse_people, dispatch


def expect_invalid(function, value):
    try:
        function(value)
    except ValueError:
        return
    raise AssertionError('應拒絕：' + repr(value))


assert remaining_seats(20, 8) == 12
assert remaining_seats(0, 0) == 0
assert remaining_seats(20, 20) == 0
for pair in [[True, 0], [20, False], ['20', 1], [20, 1.5], [-1, 0], [2, 3], [2, -1]]:
    capacity = pair[0]
    reserved = pair[1]
    try:
        remaining_seats(capacity, reserved)
    except ValueError:
        pass
    else:
        raise AssertionError('非法內部席次應拒絕')
for pair in [['1', 1], ['12', 12], ['99', 99], ['01', 1]]:
    raw = pair[0]
    expected = pair[1]
    assert parse_people(raw) == expected
for raw in ['', '0', '00', '100', '-1', ' 3 ', '+3', '1.5', '１', '١', None, 3, True, []]:
    expect_invalid(parse_people, raw)
for pair in [['1', True], ['12', True], ['13', False], ['99', False]]:
    raw = pair[0]
    fits = pair[1]
    result = dispatch('GET', '/activity', raw)
    assert result['status'] == 200
    assert result['body']['remaining'] == 12
    assert result['body']['fits'] is fits
for raw in ['0', 'x', None]:
    assert dispatch('GET', '/activity', raw)['status'] == 400
assert dispatch('POST', '/activity', '1')['status'] == 405
assert dispatch('GET', '/missing', '1')['status'] == 404
assert dispatch('POST', '/missing', 'x')['status'] == 404  # path checked first
assert dispatch('GET', '/activity?people=3', '3')['status'] == 404
first = dispatch('GET', '/activity', '3')
first['body']['remaining'] = 0
assert dispatch('GET', '/activity', '3')['body']['remaining'] == 12
print('PASS: types, bounds, routes, repeatability; no HTTP/network tested')
