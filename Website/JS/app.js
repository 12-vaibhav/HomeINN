var app = angular.module('homeInnApp', ['ngRoute']);

app.config(['$routeProvider', '$locationProvider', function($routeProvider, $locationProvider) {
    $locationProvider.hashPrefix('!');

    $routeProvider
        .when('/', {
            templateUrl: 'views/home.html',
            controller: 'HomeController'
        })
        .when('/listings', {
            templateUrl: 'views/listings.html',
            controller: 'ListingsController'
        })
        .when('/property/:id', {
            templateUrl: 'views/property-detail.html',
            controller: 'PropertyDetailController'
        })
        .when('/add-property', {
            templateUrl: 'views/add-property.html',
            controller: 'AddPropertyController'
        })
        .when('/dashboard', {
            templateUrl: 'views/dashboard.html',
            controller: 'DashboardController'
        })
        .when('/login', {
            templateUrl: 'views/login.html',
            controller: 'AuthController'
        })
        .otherwise({
            redirectTo: '/'
        });
}]);

app.run(['$rootScope', '$http', '$location', function($rootScope, $http, $location) {
    $rootScope.currentUser = null;
    $rootScope.sessionChecked = false;

    $rootScope.refreshSession = function() {
        return $http.get('/api/session').then(function(res) {
            if (res.data && res.data.authenticated && res.data.user) {
                $rootScope.currentUser = res.data.user;
            } else {
                $rootScope.currentUser = null;
            }
            $rootScope.sessionChecked = true;
        }).catch(function() {
            $rootScope.currentUser = null;
            $rootScope.sessionChecked = true;
        });
    };

    $rootScope.logout = function() {
        $http.post('/api/logout').finally(function() {
            $rootScope.currentUser = null;
            $location.path('/login');
        });
    };

    $rootScope.refreshSession();
}]);

app.controller('NavController', ['$scope', '$rootScope', '$location', function($scope, $rootScope, $location) {
    $scope.isActive = function(path) {
        return $location.path() === path;
    };

    $scope.getUserInitial = function() {
        var user = $rootScope.currentUser;
        if (!user) return 'U';
        var label = user.name || user.email || 'U';
        return label.trim().charAt(0).toUpperCase();
    };
}]);

app.controller('HomeController', ['$scope', '$http', function($scope, $http) {
    $scope.featuredProperties = [];
    $scope.loading = true;

    $http.get('/api/properties').then(function(res) {
        var list = Array.isArray(res.data) ? res.data : (res.data.properties || []);
        $scope.featuredProperties = list.filter(function(p) {
            return p.isFeatured;
        }).slice(0, 6);
        if ($scope.featuredProperties.length === 0) {
            $scope.featuredProperties = list.slice(0, 6);
        }
        $scope.loading = false;
    }).catch(function() {
        $scope.loading = false;
    });
}]);

app.controller('ListingsController', ['$scope', '$http', function($scope, $http) {
    $scope.properties = [];
    $scope.loading = true;
    $scope.filters = {
        search: '',
        type: '',
        stayMode: ''
    };

    $scope.loadProperties = function() {
        $scope.loading = true;
        $http.get('/api/properties', { params: $scope.filters }).then(function(res) {
            var list = Array.isArray(res.data) ? res.data : (res.data.properties || []);
            $scope.properties = list.sort(function(a, b) {
                return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
            });
            $scope.loading = false;
        }).catch(function() {
            $scope.loading = false;
        });
    };

    $scope.loadProperties();
}]);

app.controller('PropertyDetailController', ['$scope', '$routeParams', '$http', function($scope, $routeParams, $http) {
    $scope.property = null;
    $scope.loading = true;
    $scope.error = '';

    $http.get('/api/properties/' + $routeParams.id).then(function(res) {
        $scope.property = res.data.property || res.data;
        $scope.loading = false;
    }).catch(function() {
        $scope.error = 'Property not found.';
        $scope.loading = false;
    });
}]);

app.controller('AddPropertyController', ['$scope', '$rootScope', '$http', '$location', function($scope, $rootScope, $http, $location) {
    $scope.property = {
        title: '',
        location: 'Bidholi',
        stayMode: 'long-term',
        type: 'Hostel',
        rent: '',
        deposit: '',
        description: '',
        contactPhone: '',
        selfDeclarationAccepted: false
    };
    $scope.selectedFiles = [];
    $scope.submitting = false;
    $scope.errorMessage = '';
    $scope.createdProperty = null;
    $scope.showFoundingPartnerModal = false;

    $scope.handleImageSelection = function(input) {
        var files = (input && input.files) ? input.files : input;
        $scope.$applyAsync(function() {
            $scope.selectedFiles = Array.from(files || []);
        });
    };

    $scope.onFilesSelected = function(inputElement) {
        $scope.handleImageSelection(inputElement);
    };

    $scope.submitProperty = function() {
        if (!$scope.property.selfDeclarationAccepted) {
            $scope.errorMessage = 'Please accept the digital self-declaration before publishing.';
            return;
        }

        $scope.submitting = true;
        $scope.errorMessage = '';

        var formData = new FormData();
        Object.keys($scope.property).forEach(function(key) {
            formData.append(key, $scope.property[key]);
        });
        $scope.selectedFiles.forEach(function(file) {
            formData.append('images', file);
        });

        $http.post('/api/properties', formData, {
            transformRequest: angular.identity,
            headers: { 'Content-Type': undefined }
        }).then(function(res) {
            $scope.submitting = false;
            $scope.createdProperty = res.data.property || res.data;
            $scope.showFoundingPartnerModal = true;
        }).catch(function(err) {
            $scope.submitting = false;
            $scope.errorMessage = (err.data && err.data.message) || 'Could not publish property.';
        });
    };

    $scope.continueFreeListing = function() {
        $scope.showFoundingPartnerModal = false;
        $location.path('/dashboard');
    };
}]);

app.controller('DashboardController', ['$scope', '$rootScope', '$http', function($scope, $rootScope, $http) {
    $scope.properties = [];
    $scope.loading = true;

    $scope.loadMyProperties = function() {
        $scope.loading = true;
        $http.get('/api/properties').then(function(res) {
            var list = Array.isArray(res.data) ? res.data : (res.data.properties || []);
            if ($rootScope.currentUser && $rootScope.currentUser._id) {
                $scope.properties = list.filter(function(p) {
                    return !p.ownerId || p.ownerId === $rootScope.currentUser._id;
                });
            } else {
                $scope.properties = list;
            }
            $scope.loading = false;
        }).catch(function() {
            $scope.loading = false;
        });
    };

    $scope.deleteProperty = function(id) {
        $http.delete('/api/properties/' + id).then(function() {
            $scope.properties = $scope.properties.filter(function(p) {
                return p._id !== id;
            });
        });
    };

    $scope.loadMyProperties();
}]);

app.controller('AuthController', ['$scope', '$rootScope', '$http', '$location', function($scope, $rootScope, $http, $location) {
    $scope.isLogin = false;
    $scope.loading = false;
    $scope.statusMessage = '';
    $scope.isError = false;

    $scope.loginData = {
        email: '',
        password: ''
    };

    $scope.registerData = {
        name: '',
        email: '',
        password: '',
        role: 'student'
    };

    $scope.switchTab = function(loginMode) {
        $scope.isLogin = Boolean(loginMode);
        $scope.statusMessage = '';
        $scope.isError = false;
    };

    function applyAuthenticatedUser(data) {
        var user = data && (data.user || data);
        if (user && (user.email || user._id || user.role)) {
            $rootScope.currentUser = user;
            return true;
        }
        return false;
    }

    $scope.handleLogin = function(form) {
        if (form && form.$invalid) return;
        $scope.loading = true;
        $scope.statusMessage = '';
        $scope.isError = false;

        $http.post('/api/login', $scope.loginData).then(function(res) {
            $scope.loading = false;
            if (applyAuthenticatedUser(res.data)) {
                $scope.statusMessage = 'Signed in successfully!';
                var target = ($rootScope.currentUser.role === 'owner') ? '/add-property' : '/listings';
                $location.path(target);
            } else {
                $scope.isError = true;
                $scope.statusMessage = (res.data && res.data.message) || 'Login response missing user data.';
            }
        }).catch(function(err) {
            $scope.loading = false;
            $scope.isError = true;
            $scope.statusMessage = (err.data && err.data.message) || 'Invalid email or password.';
        });
    };

    $scope.handleRegister = function(form) {
        if (form && form.$invalid) return;
        $scope.loading = true;
        $scope.statusMessage = '';
        $scope.isError = false;

        $http.post('/api/register', $scope.registerData).then(function(res) {
            $scope.loading = false;
            if (applyAuthenticatedUser(res.data)) {
                $scope.statusMessage = 'Account created successfully!';
                var target = ($rootScope.currentUser.role === 'owner') ? '/add-property' : '/listings';
                $location.path(target);
            } else {
                $scope.loginData.email = $scope.registerData.email;
                $scope.loginData.password = $scope.registerData.password;
                $scope.handleLogin();
            }
        }).catch(function(err) {
            $scope.loading = false;
            $scope.isError = true;
            $scope.statusMessage = (err.data && err.data.message) || 'Could not create account.';
        });
    };
}]);