from django.core.exceptions import TooManyFieldsSent
from django.http import JsonResponse
from .service import dispatch


def reply(body, status):
    response = JsonResponse(body, status=status, json_dumps_params={'ensure_ascii': False})
    response['Cache-Control'] = 'no-store'
    return response


def activity(request):
    if request.method != 'GET':
        response = reply({'error': '只接受GET'}, 405)
        response['Allow'] = 'GET'
        if request.method == 'HEAD':
            response.content = b''
        return response
    if len(request.META.get('QUERY_STRING', '')) > 2048:
        return reply({'error': '查詢過長'}, 400)
    try:
        query = request.GET
        if len(query) != 1 or 'people' not in query:
            return reply({'error': '需且只接受people參數'}, 400)
        values = query.getlist('people')
        if len(values) != 1:
            return reply({'error': 'people不可重複'}, 400)
    except TooManyFieldsSent:
        return reply({'error': '查詢欄位過多'}, 400)
    result = dispatch('GET', '/activity', values[0])
    return reply(result['body'], result['status'])
